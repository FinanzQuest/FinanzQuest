-- =============================================================================
-- RLS for users.spaces
-- Depends on: users.spaces, users.can_manage_space, users.current_space_id
-- -----------------------------------------------------------------------------
-- Read: the caller's own space (public space without membership) and spaces
-- the caller manages. No write policies: only SECURITY DEFINER functions write.
-- =============================================================================

ALTER TABLE users.spaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members and managers can read spaces" ON users.spaces
FOR SELECT TO authenticated
USING (id = users.current_space_id() OR users.can_manage_space(id));
