-- =============================================================================
-- RLS policies for users.special_roles
-- Depends on: users.special_roles (03-tables/users/special_roles.sql),
--             auth.uid() (auth schema, created by GoTrue),
--             users.has_role (04-functions/users/has_role.sql),
--             users.can_view_learner (04-functions/users/can_view_learner.sql)
-- =============================================================================

ALTER TABLE users.special_roles ENABLE ROW LEVEL SECURITY;

-- Users can read their own role
CREATE POLICY "Users can view own role"
ON users.special_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Only admins can update roles
CREATE POLICY "Admins can update roles"
ON users.special_roles FOR UPDATE
TO authenticated
USING (users.has_role('admin'));

-- Admins can insert new user roles
CREATE POLICY "Admins can insert roles"
ON users.special_roles FOR INSERT
TO authenticated
WITH CHECK (users.has_role('admin'));

-- Admins can delete user roles
CREATE POLICY "Admins can delete roles"
ON users.special_roles FOR DELETE
TO authenticated
USING (users.has_role('admin'));

-- Space managers read the roles of their spaces' users, platform admins
-- everyone's (users.can_view_learner = self OR manages the user's space)
CREATE POLICY "Space managers can view special roles"
ON users.special_roles FOR SELECT TO authenticated
USING (users.can_view_learner(user_id));
