-- =============================================================================
-- RLS for users.space_memberships
-- Depends on: users.space_memberships, users.can_manage_space, auth.uid()
-- -----------------------------------------------------------------------------
-- Read: the own membership and the memberships of managed spaces. No write
-- policies: only SECURITY DEFINER functions write.
-- =============================================================================

ALTER TABLE users.space_memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own membership and managers can read space_memberships" ON users.space_memberships
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR users.can_manage_space(space_id));
