-- =============================================================================
-- RLS for users.space_invites
-- Depends on: users.space_invites, users.can_manage_space
-- -----------------------------------------------------------------------------
-- Read: managers of the space only (members do not see the code; the join
-- page resolves a code through a SECURITY DEFINER function). No write
-- policies: only SECURITY DEFINER functions write.
-- =============================================================================

ALTER TABLE users.space_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers can read space_invites" ON users.space_invites
FOR SELECT TO authenticated
USING (users.can_manage_space(space_id));
