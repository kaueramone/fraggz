-- Part 3: Safety & Administration Schema
-- Migration: 009_safety_admin_schema.sql

-- 1. Add role column to profiles
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('user', 'mod', 'admin');
    END IF;
END $$;

ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role user_role DEFAULT 'user';

-- 2. Create report_target_type enum
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_target_type') THEN
        CREATE TYPE report_target_type AS ENUM ('post', 'user', 'comment');
    END IF;
END $$;

-- 3. Create report_status enum
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
        CREATE TYPE report_status AS ENUM ('pending', 'resolved', 'dismissed');
    END IF;
END $$;

-- 4. Create reports table
CREATE TABLE IF NOT EXISTS reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
    target_type report_target_type NOT NULL,
    target_id uuid NOT NULL,
    reason text NOT NULL,
    description text,
    status report_status DEFAULT 'pending',
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    resolved_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
    resolved_at timestamp with time zone
);

-- 5. Create indexes
CREATE INDEX IF NOT EXISTS reports_status_idx ON reports(status);
CREATE INDEX IF NOT EXISTS reports_reporter_idx ON reports(reporter_id);
CREATE INDEX IF NOT EXISTS reports_target_idx ON reports(target_type, target_id);
CREATE INDEX IF NOT EXISTS reports_created_at_idx ON reports(created_at DESC);

-- 6. Enable RLS
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for reports

-- Anyone authenticated can create a report
CREATE POLICY "Users can create reports"
ON reports FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reporter_id);

-- Only admins and mods can view reports
CREATE POLICY "Admins and mods can view all reports"
ON reports FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'mod')
    )
);

-- Only admins and mods can update reports
CREATE POLICY "Admins and mods can update reports"
ON reports FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'mod')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'mod')
    )
);

-- 8. Add banned status to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS banned_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS banned_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS ban_reason text;

-- 9. Create index for banned users
CREATE INDEX IF NOT EXISTS profiles_is_banned_idx ON profiles(is_banned);
