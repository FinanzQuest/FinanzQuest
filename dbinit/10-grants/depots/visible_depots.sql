-- =============================================================================
-- GRANTs targeting depots.visible_depots (view)
-- -----------------------------------------------------------------------------
-- Internal filter of the owner-run value views; undoes the schema-wide
-- SELECT from 08-roles/authenticated.
-- =============================================================================

REVOKE ALL ON depots.visible_depots FROM PUBLIC, anon, authenticated;
