-- ========================================
-- DEMO DATA SEEDING SCRIPT FOR TASK WORKFLOW
-- ========================================
-- Purpose: Populate database with realistic demo data for SIH 2025 presentation
-- Date: 2025-12-09
-- Usage: Run this AFTER migrations are complete and users are created
-- ========================================

BEGIN;

-- ========================================
-- 1. SEED DEMO DOCUMENTS
-- ========================================
-- Create sample documents that tasks will be linked to

-- Document 1: Urgent Safety Report (High Priority)
INSERT INTO public.documents (
  id,
  title,
  filename,
  description,
  category,
  status,
  priority,
  created_by,
  file_size,
  content_type,
  s3_key,
  extracted_text,
  summary,
  language,
  confidence,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0001-000000000001'::uuid,
  'Urgent Safety Incident Report - Aluva Station',
  'safety_incident_aluva_20251209.pdf',
  'Critical safety incident at Aluva Metro Station requiring immediate attention',
  'SAFETY',
  'COMPLETED',
  9,
  (SELECT id FROM auth.users WHERE email = 'admin@kmrl.gov.in' LIMIT 1),
  245678,
  'application/pdf',
  'documents/2025/12/safety_incident_aluva_20251209.pdf',
  'Emergency Safety Incident Report\n\nDate: December 9, 2025\nLocation: Aluva Metro Station\nReported By: Station Manager\n\nIncident Description:\nAt approximately 14:30 hours, a passenger reported smoke emanating from the electrical panel near Platform 2. Immediate evacuation protocol was initiated. Station staff and emergency response team were mobilized.\n\nImmediate Actions Taken:\n1. Platform 2 evacuated immediately\n2. Emergency services notified\n3. Electrical systems isolated\n4. Station operations temporarily suspended\n\nCasualties: None reported\nProperty Damage: Electrical panel damage estimated at Rs. 2,50,000\n\nFollow-up Required:\n- Complete electrical system inspection\n- Replace damaged panel\n- Review safety protocols\n- File insurance claim\n\nUrgent Action Required: Engineering and Safety teams to investigate root cause within 24 hours.',
  'Critical safety incident at Aluva Station involving electrical panel smoke. Platform evacuated, no casualties. Requires immediate engineering and safety team investigation. Estimated damage: Rs. 2.5 lakhs.',
  'en',
  0.95,
  NOW() - INTERVAL '2 hours',
  NOW() - INTERVAL '2 hours'
) ON CONFLICT (id) DO NOTHING;

-- Document 2: Budget Approval Request (Medium Priority)
INSERT INTO public.documents (
  id,
  title,
  filename,
  description,
  category,
  status,
  priority,
  created_by,
  file_size,
  content_type,
  s3_key,
  extracted_text,
  summary,
  language,
  confidence,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0002-000000000002'::uuid,
  'Q1 2026 Maintenance Budget Approval Request',
  'budget_approval_q1_2026.pdf',
  'Quarterly budget approval for track and station maintenance',
  'FINANCE',
  'COMPLETED',
  6,
  (SELECT id FROM auth.users WHERE email = 'finance.manager@kmrl.gov.in' LIMIT 1),
  156789,
  'application/pdf',
  'documents/2025/12/budget_approval_q1_2026.pdf',
  'Budget Approval Request\n\nDepartment: Engineering & Maintenance\nPeriod: Q1 2026 (January - March)\nRequested Amount: Rs. 50,00,000\n\nBreakdown:\n1. Track Maintenance - Rs. 20,00,000\n   - Rail inspection and replacement\n   - Ballast cleaning and renewal\n   - Track geometry correction\n\n2. Station Maintenance - Rs. 15,00,000\n   - Platform repairs\n   - Escalator servicing\n   - Lighting upgrades\n\n3. Safety Equipment - Rs. 10,00,000\n   - Fire suppression system maintenance\n   - CCTV upgrades\n   - Emergency lighting\n\n4. Contingency - Rs. 5,00,000\n\nJustification: Regular preventive maintenance to ensure safe operations and comply with Metro Rail Safety Standards.\n\nApproval Required From:\n- Engineering Manager\n- Finance Manager\n- Managing Director',
  'Q1 2026 maintenance budget request of Rs. 50 lakhs covering track maintenance (20L), station maintenance (15L), safety equipment (10L), and contingency (5L). Requires multi-level approval.',
  'en',
  0.92,
  NOW() - INTERVAL '1 day',
  NOW() - INTERVAL '1 day'
) ON CONFLICT (id) DO NOTHING;

-- Document 3: Track Maintenance Schedule (Medium Priority)
INSERT INTO public.documents (
  id,
  title,
  filename,
  description,
  category,
  status,
  priority,
  created_by,
  file_size,
  content_type,
  s3_key,
  extracted_text,
  summary,
  language,
  confidence,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0003-000000000003'::uuid,
  'December 2025 Track Maintenance Schedule',
  'track_maintenance_dec_2025.pdf',
  'Scheduled track maintenance activities for December 2025',
  'ENGINEERING',
  'COMPLETED',
  5,
  (SELECT id FROM auth.users WHERE email = 'engg.manager@kmrl.gov.in' LIMIT 1),
  98765,
  'application/pdf',
  'documents/2025/12/track_maintenance_dec_2025.pdf',
  'Track Maintenance Schedule - December 2025\n\nSection: Aluva to Palarivattom Junction\nScheduled Dates: December 15-17, 2025\nDuration: 3 days (Night shifts: 23:00 - 05:00)\n\nActivities:\nDay 1 (Dec 15):\n- Track geometry inspection\n- Rail wear measurement\n- Fastener inspection\n\nDay 2 (Dec 16):\n- Ballast cleaning\n- Drainage system check\n- Signal system testing\n\nDay 3 (Dec 17):\n- Final inspection\n- Track alignment verification\n- Documentation and reporting\n\nTeam Composition:\n- Team Lead: Rajesh Kumar\n- Engineers: 4\n- Technicians: 8\n- Safety Officers: 2\n\nContact: Rajesh Kumar (+91-484-2206123)\n\nService Impact: No passenger service disruption expected (night maintenance window)',
  'Scheduled 3-day track maintenance from Aluva to Palarivattom (Dec 15-17). Night shift operations with 14-member team. Activities include inspection, ballast cleaning, and signal testing.',
  'en',
  0.89,
  NOW() - INTERVAL '3 days',
  NOW() - INTERVAL '3 days'
) ON CONFLICT (id) DO NOTHING;

-- Document 4: HR Policy Update (Low Priority)
INSERT INTO public.documents (
  id,
  title,
  filename,
  description,
  category,
  status,
  priority,
  created_by,
  file_size,
  content_type,
  s3_key,
  extracted_text,
  summary,
  language,
  confidence,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0004-000000000004'::uuid,
  'Updated Leave Policy 2026',
  'leave_policy_2026.pdf',
  'Revised leave policy effective January 1, 2026',
  'HR',
  'COMPLETED',
  3,
  (SELECT id FROM auth.users WHERE email = 'hr@kmrl.gov.in' LIMIT 1),
  67890,
  'application/pdf',
  'documents/2025/12/leave_policy_2026.pdf',
  'Leave Policy Update - Effective January 1, 2026\n\nRevised Leave Entitlements:\n\n1. Casual Leave: 12 days per year (previously 10)\n2. Sick Leave: 10 days per year (unchanged)\n3. Earned Leave: 15 days per year (previously 12)\n4. Maternity Leave: 180 days (as per government norms)\n5. Paternity Leave: 15 days (new addition)\n\nKey Changes:\n- Increased casual and earned leave\n- Introduction of paternity leave\n- Work-from-home option for administrative staff (2 days per week)\n- Extended bereavement leave to 7 days\n\nApplication Process:\n- Apply via HRMS portal\n- Manager approval required\n- 7-day advance notice for planned leave\n- Emergency leave can be applied retrospectively\n\nContact: HR Department (hr@kmrl.gov.in)',
  'Updated leave policy for 2026 with increased casual (12 days) and earned leave (15 days). New paternity leave (15 days) and WFH option for admin staff.',
  'en',
  0.91,
  NOW() - INTERVAL '5 days',
  NOW() - INTERVAL '5 days'
) ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 2. SEED DEMO TASKS
-- ========================================
-- Create tasks at different stages of the workflow

-- TASK 1: Urgent Safety Task - Assigned and In Progress
INSERT INTO public.tasks (
  id,
  title,
  description,
  document_id,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at,
  updated_at
) VALUES (
  '10000000-0000-0000-0001-000000000001'::uuid,
  'URGENT: Investigate Aluva Station Electrical Incident',
  'Critical safety incident requiring immediate investigation. Electrical panel smoke detected at Platform 2. Conduct root cause analysis, assess damage, and provide recommendations within 24 hours.',
  '00000000-0000-0000-0001-000000000001'::uuid,
  'in_progress',
  9,
  'admin@kmrl.gov.in',
  'ops.staff@kmrl.gov.in',
  NOW() + INTERVAL '6 hours',
  NOW() - INTERVAL '2 hours',
  NOW() - INTERVAL '30 minutes'
) ON CONFLICT (id) DO NOTHING;

-- TASK 2: Budget Approval - Awaiting Review (Submitted)
INSERT INTO public.tasks (
  id,
  title,
  description,
  document_id,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at,
  updated_at
) VALUES (
  '10000000-0000-0000-0002-000000000002'::uuid,
  'Review Q1 2026 Maintenance Budget Request',
  'Review and approve quarterly maintenance budget of Rs. 50 lakhs. Verify justification, check against annual budget allocation, and provide approval or feedback.',
  '00000000-0000-0000-0002-000000000002'::uuid,
  'submitted',
  6,
  'finance.manager@kmrl.gov.in',
  'md@kmrl.gov.in',
  NOW() + INTERVAL '3 days',
  NOW() - INTERVAL '1 day',
  NOW() - INTERVAL '2 hours'
) ON CONFLICT (id) DO NOTHING;

-- TASK 3: Maintenance Schedule - Newly Assigned
INSERT INTO public.tasks (
  id,
  title,
  description,
  document_id,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at,
  updated_at
) VALUES (
  '10000000-0000-0000-0003-000000000003'::uuid,
  'Coordinate December Track Maintenance',
  'Coordinate 3-day track maintenance schedule (Dec 15-17). Ensure team availability, equipment readiness, and safety protocols. Confirm no service disruption.',
  '00000000-0000-0000-0003-000000000003'::uuid,
  'assigned',
  5,
  'engg.manager@kmrl.gov.in',
  'maint.staff@kmrl.gov.in',
  NOW() + INTERVAL '5 days',
  NOW() - INTERVAL '3 days',
  NOW() - INTERVAL '2 days'
) ON CONFLICT (id) DO NOTHING;

-- TASK 4: HR Policy - Pending Assignment
INSERT INTO public.tasks (
  id,
  title,
  description,
  document_id,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at,
  updated_at
) VALUES (
  '10000000-0000-0000-0004-000000000004'::uuid,
  'Distribute Updated Leave Policy to All Staff',
  'Circulate updated 2026 leave policy to all employees via email and intranet. Schedule orientation sessions for department heads.',
  '00000000-0000-0000-0004-000000000004'::uuid,
  'todo',
  3,
  'hr@kmrl.gov.in',
  NULL,
  NOW() + INTERVAL '10 days',
  NOW() - INTERVAL '5 days',
  NOW() - INTERVAL '5 days'
) ON CONFLICT (id) DO NOTHING;

-- TASK 5: Another High Priority - Assigned
INSERT INTO public.tasks (
  id,
  title,
  description,
  document_id,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at,
  updated_at
) VALUES (
  '10000000-0000-0000-0005-000000000005'::uuid,
  'Complete Safety Compliance Audit',
  'Follow up on safety incident. Conduct comprehensive safety audit of all electrical panels across stations. Submit report with recommendations.',
  '00000000-0000-0000-0001-000000000001'::uuid,
  'assigned',
  8,
  'safety@kmrl.gov.in',
  'engg.manager@kmrl.gov.in',
  NOW() + INTERVAL '2 days',
  NOW() - INTERVAL '1 hour',
  NOW() - INTERVAL '1 hour'
) ON CONFLICT (id) DO NOTHING;

-- TASK 6: Completed Task (for history)
INSERT INTO public.tasks (
  id,
  title,
  description,
  document_id,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at,
  updated_at
) VALUES (
  '10000000-0000-0000-0006-000000000006'::uuid,
  'Review Station Maintenance Report - November',
  'Review completed monthly maintenance report for November 2025. All tasks completed successfully.',
  '00000000-0000-0000-0003-000000000003'::uuid,
  'approved',
  5,
  'engg.manager@kmrl.gov.in',
  'ops.staff@kmrl.gov.in',
  NOW() - INTERVAL '2 days',
  NOW() - INTERVAL '7 days',
  NOW() - INTERVAL '1 day'
) ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 3. SEED TASK EVENTS (Timeline/Audit Trail)
-- ========================================

-- Task 1 Events (Safety - In Progress)
INSERT INTO public.task_events (id, task_id, action, actor_email, old_value, new_value, comment, created_at) VALUES
  (gen_random_uuid(), '10000000-0000-0000-0001-000000000001'::uuid, 'created', 'admin@kmrl.gov.in', NULL, 'todo', 'Auto-created task from document upload', NOW() - INTERVAL '2 hours'),
  (gen_random_uuid(), '10000000-0000-0000-0001-000000000001'::uuid, 'assigned', 'admin@kmrl.gov.in', NULL, 'ops.staff@kmrl.gov.in', 'Urgent: Please investigate immediately and report findings', NOW() - INTERVAL '1 hour 50 minutes'),
  (gen_random_uuid(), '10000000-0000-0000-0001-000000000001'::uuid, 'status_changed', 'ops.staff@kmrl.gov.in', 'assigned', 'in_progress', 'Started investigation. Visited site and collected initial data.', NOW() - INTERVAL '30 minutes')
ON CONFLICT DO NOTHING;

-- Task 2 Events (Budget - Submitted)
INSERT INTO public.task_events (id, task_id, action, actor_email, old_value, new_value, comment, created_at) VALUES
  (gen_random_uuid(), '10000000-0000-0000-0002-000000000002'::uuid, 'created', 'finance.manager@kmrl.gov.in', NULL, 'todo', 'Auto-created task from document upload', NOW() - INTERVAL '1 day'),
  (gen_random_uuid(), '10000000-0000-0000-0002-000000000002'::uuid, 'assigned', 'finance.manager@kmrl.gov.in', NULL, 'engg.manager@kmrl.gov.in', 'Please review technical requirements and provide approval', NOW() - INTERVAL '20 hours'),
  (gen_random_uuid(), '10000000-0000-0000-0002-000000000002'::uuid, 'status_changed', 'engg.manager@kmrl.gov.in', 'assigned', 'in_progress', 'Reviewing budget breakdown and justification', NOW() - INTERVAL '10 hours'),
  (gen_random_uuid(), '10000000-0000-0000-0002-000000000002'::uuid, 'status_changed', 'engg.manager@kmrl.gov.in', 'in_progress', 'submitted', 'Technical review completed. Budget allocation is justified. Forwarding to MD for final approval.', NOW() - INTERVAL '2 hours'),
  (gen_random_uuid(), '10000000-0000-0000-0002-000000000002'::uuid, 'reassigned', 'engg.manager@kmrl.gov.in', 'engg.manager@kmrl.gov.in', 'md@kmrl.gov.in', 'Escalated to Managing Director for final approval', NOW() - INTERVAL '2 hours')
ON CONFLICT DO NOTHING;

-- Task 3 Events (Maintenance - Assigned)
INSERT INTO public.task_events (id, task_id, action, actor_email, old_value, new_value, comment, created_at) VALUES
  (gen_random_uuid(), '10000000-0000-0000-0003-000000000003'::uuid, 'created', 'engg.manager@kmrl.gov.in', NULL, 'todo', 'Auto-created task from document upload', NOW() - INTERVAL '3 days'),
  (gen_random_uuid(), '10000000-0000-0000-0003-000000000003'::uuid, 'assigned', 'engg.manager@kmrl.gov.in', NULL, 'maint.staff@kmrl.gov.in', 'Please coordinate the maintenance schedule with team leads', NOW() - INTERVAL '2 days')
ON CONFLICT DO NOTHING;

-- Task 4 Events (HR Policy - Unassigned)
INSERT INTO public.task_events (id, task_id, action, actor_email, old_value, new_value, comment, created_at) VALUES
  (gen_random_uuid(), '10000000-0000-0000-0004-000000000004'::uuid, 'created', 'hr@kmrl.gov.in', NULL, 'todo', 'Auto-created task from document upload', NOW() - INTERVAL '5 days')
ON CONFLICT DO NOTHING;

-- Task 5 Events (Safety Audit - Assigned)
INSERT INTO public.task_events (id, task_id, action, actor_email, old_value, new_value, comment, created_at) VALUES
  (gen_random_uuid(), '10000000-0000-0000-0005-000000000005'::uuid, 'created', 'safety@kmrl.gov.in', NULL, 'todo', 'Follow-up task for safety incident', NOW() - INTERVAL '1 hour'),
  (gen_random_uuid(), '10000000-0000-0000-0005-000000000005'::uuid, 'assigned', 'safety@kmrl.gov.in', NULL, 'engg.manager@kmrl.gov.in', 'High priority: Complete audit by end of week', NOW() - INTERVAL '1 hour')
ON CONFLICT DO NOTHING;

-- Task 6 Events (Completed)
INSERT INTO public.task_events (id, task_id, action, actor_email, old_value, new_value, comment, created_at) VALUES
  (gen_random_uuid(), '10000000-0000-0000-0006-000000000006'::uuid, 'created', 'engg.manager@kmrl.gov.in', NULL, 'todo', 'Auto-created task from document upload', NOW() - INTERVAL '7 days'),
  (gen_random_uuid(), '10000000-0000-0000-0006-000000000006'::uuid, 'assigned', 'engg.manager@kmrl.gov.in', NULL, 'ops.staff@kmrl.gov.in', 'Please review November maintenance report', NOW() - INTERVAL '6 days'),
  (gen_random_uuid(), '10000000-0000-0000-0006-000000000006'::uuid, 'status_changed', 'ops.staff@kmrl.gov.in', 'assigned', 'in_progress', 'Started reviewing maintenance logs', NOW() - INTERVAL '4 days'),
  (gen_random_uuid(), '10000000-0000-0000-0006-000000000006'::uuid, 'status_changed', 'ops.staff@kmrl.gov.in', 'in_progress', 'submitted', 'Review completed. All maintenance activities were executed as per schedule.', NOW() - INTERVAL '2 days'),
  (gen_random_uuid(), '10000000-0000-0000-0006-000000000006'::uuid, 'status_changed', 'engg.manager@kmrl.gov.in', 'submitted', 'approved', 'Approved. Excellent work by the maintenance team.', NOW() - INTERVAL '1 day')
ON CONFLICT DO NOTHING;

-- ========================================
-- 4. VERIFICATION QUERIES
-- ========================================

-- Verify documents
SELECT
  id,
  title,
  category,
  status,
  priority,
  created_by,
  created_at
FROM public.documents
WHERE id IN (
  '00000000-0000-0000-0001-000000000001'::uuid,
  '00000000-0000-0000-0002-000000000002'::uuid,
  '00000000-0000-0000-0003-000000000003'::uuid,
  '00000000-0000-0000-0004-000000000004'::uuid
)
ORDER BY priority DESC;

-- Verify tasks
SELECT
  id,
  title,
  status,
  priority,
  creator_email,
  assignee_email,
  due_date,
  created_at
FROM public.tasks
WHERE id::text LIKE '10000000-%'
ORDER BY priority DESC, created_at DESC;

-- Verify task events
SELECT
  te.task_id,
  t.title as task_title,
  te.action,
  te.actor_email,
  te.comment,
  te.created_at
FROM public.task_events te
JOIN public.tasks t ON t.id = te.task_id
WHERE te.task_id::text LIKE '10000000-%'
ORDER BY te.task_id, te.created_at;

-- Summary by status
SELECT
  status,
  COUNT(*) as task_count,
  ARRAY_AGG(DISTINCT assignee_email) as assignees
FROM public.tasks
WHERE id::text LIKE '10000000-%'
GROUP BY status
ORDER BY
  CASE status
    WHEN 'todo' THEN 1
    WHEN 'assigned' THEN 2
    WHEN 'in_progress' THEN 3
    WHEN 'submitted' THEN 4
    WHEN 'approved' THEN 5
  END;

-- Tasks by user (for inbox testing)
SELECT
  assignee_email,
  COUNT(*) as assigned_tasks,
  ARRAY_AGG(status) as statuses
FROM public.tasks
WHERE id::text LIKE '10000000-%' AND assignee_email IS NOT NULL
GROUP BY assignee_email;

COMMIT;

-- ========================================
-- SUCCESS MESSAGE
-- ========================================
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'DEMO DATA SEEDING COMPLETED SUCCESSFULLY';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Documents Created: 4';
  RAISE NOTICE 'Tasks Created: 6';
  RAISE NOTICE '  - todo: 1 (unassigned)';
  RAISE NOTICE '  - assigned: 2';
  RAISE NOTICE '  - in_progress: 1';
  RAISE NOTICE '  - submitted: 1';
  RAISE NOTICE '  - approved: 1 (completed)';
  RAISE NOTICE '';
  RAISE NOTICE 'TEST USER CREDENTIALS:';
  RAISE NOTICE '  admin@kmrl.gov.in          - Demo@123 (admin)';
  RAISE NOTICE '  md@kmrl.gov.in             - Demo@123 (manager)';
  RAISE NOTICE '  ops.staff@kmrl.gov.in      - Demo@123 (staff)';
  RAISE NOTICE '  engg.manager@kmrl.gov.in   - Demo@123 (manager)';
  RAISE NOTICE '  finance.manager@kmrl.gov.in- Demo@123 (manager)';
  RAISE NOTICE '';
  RAISE NOTICE 'DEMO WORKFLOW:';
  RAISE NOTICE '1. Login as ops.staff@kmrl.gov.in';
  RAISE NOTICE '   -> View "My Tasks" (1 in_progress task)';
  RAISE NOTICE '2. Login as md@kmrl.gov.in';
  RAISE NOTICE '   -> View "Manager Inbox" (1 submitted task for approval)';
  RAISE NOTICE '3. Login as maint.staff@kmrl.gov.in';
  RAISE NOTICE '   -> View "My Tasks" (1 assigned task to start)';
  RAISE NOTICE '4. Login as admin@kmrl.gov.in';
  RAISE NOTICE '   -> View all documents and tasks';
  RAISE NOTICE '========================================';
END $$;
