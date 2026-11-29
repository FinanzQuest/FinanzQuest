-- =============================================================================
-- RLS policies for depots.depots
-- Depends on: depots.depots (03-tables/depots/depots.sql),
--             depots.is_depot_visible, depots.can_manage_depot
--             (04-functions/depots/), users.current_space_id (EXECUTE for
--             anon and authenticated)
-- -----------------------------------------------------------------------------
-- Depots are readable within the reader's space (leaderboard, inspecting other
-- depots): members, everyone in the depot's space (anon: the public space) and
-- the space's managers (depots.is_depot_visible). Clients cannot INSERT or
-- UPDATE: cash/cash_start are money, so depots are created only by
-- depots.new_depot_for_user and cash is maintained by the ledger trigger.
-- Space managers may delete depots of their space (admin page).
-- auth_admin (GoTrue) keeps its insert policy.
-- =============================================================================

ALTER TABLE depots.depots ENABLE ROW LEVEL SECURITY;

-- the first term is a once-per-query InitPlan covering most rows (the
-- reader's own space); is_depot_visible decides the rest per row
CREATE POLICY "Visible depots can be read" ON depots.depots
FOR SELECT TO anon, authenticated
USING (space_id = (SELECT users.current_space_id()) OR depots.is_depot_visible(id));

CREATE POLICY "auth_admin_insert" ON depots.depots
FOR INSERT TO auth_admin
WITH CHECK (true);

CREATE POLICY "Space managers can delete depots"
ON depots.depots FOR DELETE TO authenticated
USING (depots.can_manage_depot(id));
