-- =============================================================================
-- GRANTs targeting users.public_space_id (function)
-- -----------------------------------------------------------------------------
-- Not secret, and the column default of depots.depots.space_id: every role
-- that may insert a depot needs it, so EXECUTE stays with PUBLIC.
-- =============================================================================

GRANT EXECUTE ON FUNCTION users.public_space_id() TO authenticated;
