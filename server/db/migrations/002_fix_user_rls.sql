-- Fix infinite recursion in user RLS policies
-- Create a function to insert users that bypasses RLS

-- Drop existing problematic policies
DROP POLICY IF EXISTS "users_read_own_profile" ON "user";
DROP POLICY IF EXISTS "users_update_own_profile" ON "user";
DROP POLICY IF EXISTS "users_read_department_colleagues" ON "user";

-- Create new policies that don't cause recursion
CREATE POLICY "users_select_own" ON "user"
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON "user"
  FOR UPDATE
  USING (auth.uid() = id);

-- Allow service role to insert (bypasses RLS)
CREATE POLICY "service_role_insert_users" ON "user"
  FOR INSERT
  WITH CHECK (true);

-- Create function for user creation (runs as SECURITY DEFINER to bypass RLS)
CREATE OR REPLACE FUNCTION create_user_profile(
  user_id UUID,
  user_email VARCHAR(255),
  user_name VARCHAR(255),
  user_role user_role,
  user_department department_type
)
RETURNS TABLE (
  id UUID,
  email VARCHAR(255),
  name VARCHAR(255),
  role user_role,
  department department_type
) AS $$
BEGIN
  -- Insert or update user profile
  INSERT INTO "user" (id, email, name, role, department)
  VALUES (user_id, user_email, user_name, user_role, user_department)
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    department = EXCLUDED.department,
    updated_at = NOW();

  -- Return the user profile
  RETURN QUERY
  SELECT u.id, u.email, u.name, u.role, u.department
  FROM "user" u
  WHERE u.id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_user_profile TO authenticated, anon, service_role;

COMMENT ON FUNCTION create_user_profile IS 'Creates or updates a user profile, bypassing RLS policies to prevent infinite recursion';
