-- =============================================================================
-- RLS for users.space_creation_keys
-- Depends on: users.space_creation_keys, users.has_role
-- -----------------------------------------------------------------------------
-- Read: platform admins only (admin UI lists minted keys). No write policies:
-- only SECURITY DEFINER functions write.
-- =============================================================================

ALTER TABLE users.space_creation_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read space_creation_keys" ON users.space_creation_keys
FOR SELECT TO authenticated
USING (users.has_role('admin'));
