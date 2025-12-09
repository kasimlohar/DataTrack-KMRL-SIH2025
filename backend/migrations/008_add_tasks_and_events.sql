-- Migration: Add Tasks and Task Events Tables
-- Description: Task workflow management with status tracking and audit trail
-- Date: 2025-12-09

BEGIN;

-- =========================
-- 1. TASKS TABLE
-- =========================

CREATE TABLE IF NOT EXISTS public.tasks (
  -- Primary key
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Link to document (optional - tasks can exist independently)
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,

  -- Task metadata
  title text NOT NULL,
  description text,

  -- User references (using email for flexibility)
  creator_email text NOT NULL,
  assignee_email text,

  -- Status enum
  status text NOT NULL DEFAULT 'todo',
  CONSTRAINT tasks_status_check CHECK (
    status IN ('todo', 'assigned', 'in_progress', 'submitted', 'approved', 'rejected')
  ),

  -- Priority and due date
  priority integer DEFAULT 5,
  CONSTRAINT tasks_priority_check CHECK (priority BETWEEN 1 AND 10),
  due_date timestamptz,

  -- Flexible metadata storage
  payload jsonb DEFAULT '{}'::jsonb,

  -- Audit timestamps
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Soft delete support
  deleted_at timestamptz
);

-- =========================
-- 2. TASK EVENTS TABLE (Audit Trail)
-- =========================

CREATE TABLE IF NOT EXISTS public.task_events (
  -- Primary key
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Foreign key to tasks
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,

  -- Actor who performed the action
  actor_email text NOT NULL,

  -- Action performed
  action text NOT NULL,
  CONSTRAINT task_events_action_check CHECK (
    action IN ('created', 'assigned', 'status_changed', 'updated', 'commented', 'deleted')
  ),

  -- Status transition (for status_changed actions)
  from_status text,
  to_status text,

  -- Optional comment/note
  comment text,

  -- Additional metadata
  metadata jsonb DEFAULT '{}'::jsonb,

  -- Timestamp
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =========================
-- 3. INDEXES FOR PERFORMANCE
-- =========================

-- Tasks table indexes
CREATE INDEX IF NOT EXISTS idx_tasks_document_id ON public.tasks(document_id) WHERE document_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_creator_email ON public.tasks(creator_email);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_email ON public.tasks(assignee_email) WHERE assignee_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON public.tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON public.tasks(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON public.tasks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON public.tasks(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_deleted_at ON public.tasks(deleted_at) WHERE deleted_at IS NULL; -- For active tasks

-- Task events table indexes
CREATE INDEX IF NOT EXISTS idx_task_events_task_id ON public.task_events(task_id);
CREATE INDEX IF NOT EXISTS idx_task_events_actor_email ON public.task_events(actor_email);
CREATE INDEX IF NOT EXISTS idx_task_events_action ON public.task_events(action);
CREATE INDEX IF NOT EXISTS idx_task_events_created_at ON public.task_events(created_at DESC);

-- Composite index for task timeline queries
CREATE INDEX IF NOT EXISTS idx_task_events_task_created ON public.task_events(task_id, created_at DESC);

-- =========================
-- 4. TRIGGERS FOR AUTO-UPDATING updated_at
-- =========================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on tasks table
CREATE TRIGGER trigger_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_tasks_updated_at();

-- =========================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================

-- Enable RLS on tasks table
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view tasks they created or are assigned to
CREATE POLICY tasks_select_policy ON public.tasks
  FOR SELECT
  USING (
    creator_email = current_setting('request.jwt.claims', true)::json->>'email'
    OR assignee_email = current_setting('request.jwt.claims', true)::json->>'email'
    OR (current_setting('request.jwt.claims', true)::json->>'role')::text IN ('admin', 'manager')
  );

-- Policy: Users can insert tasks
CREATE POLICY tasks_insert_policy ON public.tasks
  FOR INSERT
  WITH CHECK (
    creator_email = current_setting('request.jwt.claims', true)::json->>'email'
  );

-- Policy: Users can update tasks they created or are assigned to
CREATE POLICY tasks_update_policy ON public.tasks
  FOR UPDATE
  USING (
    creator_email = current_setting('request.jwt.claims', true)::json->>'email'
    OR assignee_email = current_setting('request.jwt.claims', true)::json->>'email'
    OR (current_setting('request.jwt.claims', true)::json->>'role')::text IN ('admin', 'manager')
  );

-- Policy: Only creators or admins can delete tasks (soft delete)
CREATE POLICY tasks_delete_policy ON public.tasks
  FOR DELETE
  USING (
    creator_email = current_setting('request.jwt.claims', true)::json->>'email'
    OR (current_setting('request.jwt.claims', true)::json->>'role')::text = 'admin'
  );

-- Enable RLS on task_events table
ALTER TABLE public.task_events ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view events for tasks they have access to
CREATE POLICY task_events_select_policy ON public.task_events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_events.task_id
      AND (
        t.creator_email = current_setting('request.jwt.claims', true)::json->>'email'
        OR t.assignee_email = current_setting('request.jwt.claims', true)::json->>'email'
        OR (current_setting('request.jwt.claims', true)::json->>'role')::text IN ('admin', 'manager')
      )
    )
  );

-- Policy: Users can insert events for tasks they have access to
CREATE POLICY task_events_insert_policy ON public.task_events
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_events.task_id
      AND (
        t.creator_email = current_setting('request.jwt.claims', true)::json->>'email'
        OR t.assignee_email = current_setting('request.jwt.claims', true)::json->>'email'
        OR (current_setting('request.jwt.claims', true)::json->>'role')::text IN ('admin', 'manager')
      )
    )
  );

-- =========================
-- 6. HELPER FUNCTIONS
-- =========================

-- Function to automatically create task event on status change
CREATE OR REPLACE FUNCTION public.log_task_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if status actually changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.task_events (
      task_id,
      actor_email,
      action,
      from_status,
      to_status,
      metadata
    ) VALUES (
      NEW.id,
      COALESCE(
        current_setting('request.jwt.claims', true)::json->>'email',
        'system'
      ),
      'status_changed',
      OLD.status,
      NEW.status,
      jsonb_build_object(
        'old_assignee', OLD.assignee_email,
        'new_assignee', NEW.assignee_email,
        'updated_at', NEW.updated_at
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically log status changes
CREATE TRIGGER trigger_log_task_status_change
  AFTER UPDATE ON public.tasks
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.log_task_status_change();

-- =========================
-- 7. RECORD MIGRATION
-- =========================

INSERT INTO public.migration_history (version, description)
VALUES ('008', 'Add tasks and task_events tables with RLS policies and triggers')
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- =========================
-- ROLLBACK SCRIPT (for reference, not executed)
-- =========================
-- DROP TRIGGER IF EXISTS trigger_log_task_status_change ON public.tasks;
-- DROP TRIGGER IF EXISTS trigger_tasks_updated_at ON public.tasks;
-- DROP FUNCTION IF EXISTS public.log_task_status_change();
-- DROP FUNCTION IF EXISTS public.update_tasks_updated_at();
-- DROP TABLE IF EXISTS public.task_events CASCADE;
-- DROP TABLE IF EXISTS public.tasks CASCADE;
-- DELETE FROM public.migration_history WHERE version = '008';
