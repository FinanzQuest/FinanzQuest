-- =============================================================================
-- depots.visible_depots
-- Depends on: depots.depots, users.spaces, users.space_memberships,
--             users.space_admins, users.special_roles,
--             auth.uid() (auth schema, created by GoTrue)
-- -----------------------------------------------------------------------------
-- The depots the reader may see: the rule of depots.is_depot_visible
-- (member, depot in the reader's space — anon: the public space — or the
-- reader manages its space) as a set. Filters the owner-run value views
-- (depots.current_values, depots.values and through them aggregated_values /
-- leaderboard), which bypass the depots.depots RLS.
-- Set-based instead of a per-row is_depot_visible call: the reader's space
-- and admin flag are InitPlans (evaluated once), the managed spaces one
-- hashed subplan. security_barrier keeps callers' non-leakproof quals from
-- running before the filter. Internal: no client grants.
-- =============================================================================

CREATE OR REPLACE VIEW depots.visible_depots
WITH (security_barrier = true) AS
SELECT d.id, d.cash_start, d.space_id
FROM depots.depots d
WHERE (SELECT auth.uid()) = ANY (d.users)
   -- the reader's space (users.current_space_id)
   OR d.space_id = (SELECT COALESCE(
        (SELECT m.space_id FROM users.space_memberships m WHERE m.user_id = auth.uid()),
        (SELECT p.id FROM users.spaces p WHERE p.is_public)))
   -- platform admins manage every space
   OR (SELECT EXISTS (SELECT 1 FROM users.special_roles r
                      WHERE r.user_id = auth.uid() AND r.user_role = 'admin'))
   -- space admins their non-public spaces (users.can_manage_space)
   OR d.space_id IN (SELECT a.space_id
                     FROM users.space_admins a
                     JOIN users.spaces s ON s.id = a.space_id
                     WHERE a.user_id = auth.uid() AND NOT s.is_public);
