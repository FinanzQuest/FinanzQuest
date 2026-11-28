-- =============================================================================
-- users.on_auth_user_deleted (trigger on auth.users)
-- Depends on: auth.users (GoTrue), users.on_auth_user_deleted
--             (04-functions/users/on_auth_user_deleted.sql)
-- Trigger definition only. Must run after GoTrue created auth.users.
-- =============================================================================

DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;
CREATE TRIGGER on_auth_user_deleted
AFTER DELETE ON auth.users
FOR EACH ROW
EXECUTE FUNCTION users.on_auth_user_deleted();
