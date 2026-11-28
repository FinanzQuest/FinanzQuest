-- =============================================================================
-- RLS for users.inactivity_warnings
-- Depends on: users.inactivity_warnings (03-tables/users/inactivity_warnings.sql)
-- -----------------------------------------------------------------------------
-- Enabled with no policies: default deny. Clients have no grants either; only
-- the SECURITY DEFINER functions users.pending_inactivity_warnings,
-- users.mark_inactivity_warned and users.cleanup_inactive touch the table.
-- =============================================================================

ALTER TABLE users.inactivity_warnings ENABLE ROW LEVEL SECURITY;
