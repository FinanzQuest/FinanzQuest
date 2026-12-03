-- =============================================================================
-- MIGRATION 2026-12-23: GIN index on depots.depots(users) + transactions order
-- -----------------------------------------------------------------------------
-- Run from the repository root as the migration superuser:
--
--     psql -d postgres -f dbinit/migrations/2026-12-23_indexes_and_transactions_order.sql
--
--   - GIN index on depots.depots(users) for = ANY(users) / @> / && lookups
--     (created CONCURRENTLY outside the transaction block).
--   - ORDER BY dt.tstamp DESC, dt.id DESC in depots.get_transactions_with_position.
-- Re-runnable.
-- =============================================================================

\set ON_ERROR_STOP on

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_depots_users
  ON depots.depots USING GIN (users);

BEGIN;

\ir ../04-functions/depots/get_transactions_with_position.sql

COMMIT;
