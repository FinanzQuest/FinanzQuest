-- =============================================================================
-- Role: service_role
-- Also see 10-grants/ for object-specific grants to this role.
-- -----------------------------------------------------------------------------
-- The role PostgREST switches to for requests signed with the service key
-- (SUPABASE_SERVICE_ROLE_KEY, JWT claim role = service_role; GoTrue's admin
-- API accepts the same key). Deliberately powerless: no BYPASSRLS, no table
-- access, USAGE on schema users only, and EXECUTE on users.create_space (the
-- only thing the frontend's service client calls through PostgREST). Other
-- users functions that are PUBLIC-executable check auth.uid(), which is NULL
-- for this role.
-- =============================================================================

CREATE ROLE service_role NOINHERIT NOLOGIN;

ALTER ROLE service_role SET row_security = on;

-- role membership (service_role is the role being granted)
GRANT service_role TO authenticator;

-- role-scoped access
GRANT USAGE ON SCHEMA users TO service_role;
