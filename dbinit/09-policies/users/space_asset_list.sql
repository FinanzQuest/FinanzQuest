-- =============================================================================
-- RLS for users.space_asset_list
-- Depends on: users.space_asset_list, users.can_manage_space,
--             users.current_space_id
-- -----------------------------------------------------------------------------
-- Read: the list of the caller's own space and of managed spaces. No write
-- policies: only SECURITY DEFINER functions write.
-- =============================================================================

ALTER TABLE users.space_asset_list ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members and managers can read space_asset_list" ON users.space_asset_list
FOR SELECT TO authenticated
USING (space_id = users.current_space_id() OR users.can_manage_space(space_id));
