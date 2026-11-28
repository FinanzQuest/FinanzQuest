-- =============================================================================
-- users.on_auth_user_deleted() (trigger function for auth.users)
-- Depends on: depots.depots, depots.transactions
-- -----------------------------------------------------------------------------
-- depots.depots.users is a uuid[] and depots.transactions.user_id a plain uuid,
-- neither has an FK to auth.users. When an account is deleted (self-service or
-- admin, guests included): depots owned only by the user are deleted (holdings,
-- transactions, daily_values, savings plans cascade; lesson_progress.
-- reward_depot_id is SET NULL), the id is removed from shared depots, and the
-- user's transactions in shared depots are anonymised (user_id = NULL).
-- savings_plans.created_by (NOT NULL) stays as an unlinkable uuid.
-- =============================================================================

CREATE OR REPLACE FUNCTION users.on_auth_user_deleted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM depots.depots d WHERE d.users <@ ARRAY[OLD.id];
  UPDATE depots.depots d
  SET users = array_remove(d.users, OLD.id)
  WHERE OLD.id = ANY(d.users);
  UPDATE depots.transactions t SET user_id = NULL WHERE t.user_id = OLD.id;
  RETURN OLD;
END;
$$;
