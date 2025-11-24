-- Migration: Enhance notifications table
-- Description: Add priority, category, and preference support to existing notification table
-- Created: 2025-11-24

-- Add new columns to existing notification table if they don't exist
DO $$
BEGIN
  -- Add priority column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'priority'
  ) THEN
    ALTER TABLE notification ADD COLUMN priority VARCHAR(20) DEFAULT 'normal';
  END IF;

  -- Add category column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'category'
  ) THEN
    ALTER TABLE notification ADD COLUMN category VARCHAR(50) DEFAULT 'system';
  END IF;

  -- Add type column (different from notification_type enum)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'type'
  ) THEN
    ALTER TABLE notification ADD COLUMN type VARCHAR(50) DEFAULT 'info';
  END IF;

  -- Add delivered_via for multi-channel tracking
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'delivered_via'
  ) THEN
    ALTER TABLE notification ADD COLUMN delivered_via JSONB DEFAULT '[]'::jsonb;
  END IF;

  -- Add email_sent tracking
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'email_sent'
  ) THEN
    ALTER TABLE notification ADD COLUMN email_sent BOOLEAN DEFAULT FALSE;
  END IF;

  -- Add email_sent_at timestamp
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'email_sent_at'
  ) THEN
    ALTER TABLE notification ADD COLUMN email_sent_at TIMESTAMP;
  END IF;

  -- Add metadata if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'metadata'
  ) THEN
    ALTER TABLE notification ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;
  END IF;

  -- Add updated_at if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notification' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE notification ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
  END IF;
END $$;

-- Indexes for performance (only create if not exists to avoid conflicts)
CREATE INDEX IF NOT EXISTS idx_notification_user_id ON notification(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_document_id ON notification(document_id);
CREATE INDEX IF NOT EXISTS idx_notification_read ON notification(is_read);
CREATE INDEX IF NOT EXISTS idx_notification_created_at ON notification(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notification_user_unread ON notification(user_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notification_priority ON notification(priority);
CREATE INDEX IF NOT EXISTS idx_notification_category ON notification(category);
CREATE INDEX IF NOT EXISTS idx_notification_expires_at ON notification(expires_at) WHERE expires_at IS NOT NULL;

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_notification_user_read_created ON notification(user_id, is_read, created_at DESC);

-- Updated timestamp trigger
CREATE OR REPLACE FUNCTION update_notification_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notification_updated_at
  BEFORE UPDATE ON notification
  FOR EACH ROW
  EXECUTE FUNCTION update_notification_updated_at();

-- Notification preferences table (for user settings)
CREATE TABLE IF NOT EXISTS notification_preference (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,

  -- Channel preferences
  enable_websocket BOOLEAN NOT NULL DEFAULT TRUE,
  enable_email BOOLEAN NOT NULL DEFAULT TRUE,
  enable_sms BOOLEAN NOT NULL DEFAULT FALSE,

  -- Category preferences (which categories to receive)
  categories JSONB NOT NULL DEFAULT '["document_processing", "upload", "compliance", "system", "deadline"]'::jsonb,

  -- Priority threshold
  min_priority VARCHAR(20) NOT NULL DEFAULT 'normal', -- Only notify if priority >= this level

  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT FALSE,
  quiet_hours_start TIME,
  quiet_hours_end TIME,

  -- Frequency limits
  max_notifications_per_hour INTEGER DEFAULT 50,

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_user_preference UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_preference_user_id ON notification_preference(user_id);

CREATE TRIGGER trigger_notification_preference_updated_at
  BEFORE UPDATE ON notification_preference
  FOR EACH ROW
  EXECUTE FUNCTION update_notification_updated_at();

-- Function to automatically expire old notifications
CREATE OR REPLACE FUNCTION cleanup_expired_notifications()
RETURNS void AS $$
BEGIN
  DELETE FROM notification
  WHERE expires_at IS NOT NULL AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE notification IS 'Stores user notifications with multi-channel delivery tracking';
COMMENT ON COLUMN notification.delivered_via IS 'Array of delivery channels used: ["websocket", "email", "sms"]';
COMMENT ON COLUMN notification.metadata IS 'Additional notification metadata for extensibility';
COMMENT ON COLUMN notification.expires_at IS 'Optional expiration timestamp for temporary notifications';
COMMENT ON TABLE notification_preference IS 'User notification preferences and delivery settings';
