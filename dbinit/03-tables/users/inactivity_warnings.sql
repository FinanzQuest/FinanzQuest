-- =============================================================================
-- users.inactivity_warnings
-- Depends on: auth.users
-- -----------------------------------------------------------------------------
-- One row per user who was sent the "account will be deleted" mail. Written
-- only by users.mark_inactivity_warned (updater, role service_worker); read by
-- users.pending_inactivity_warnings and users.cleanup_inactive.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users.inactivity_warnings (
  user_id   uuid        PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  warned_at timestamptz NOT NULL
);
