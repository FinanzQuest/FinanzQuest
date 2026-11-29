-- =============================================================================
-- RLS for users.space_admins
-- Depends on: users.space_admins, users.can_manage_space, auth.uid()
-- -----------------------------------------------------------------------------
-- Read: the own admin rows and the admins of managed spaces. No write
-- policies: only SECURITY DEFINER functions write.
-- =============================================================================

ALTER TABLE users.space_admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own rows and managers can read space_admins" ON users.space_admins
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR users.can_manage_space(space_id));
