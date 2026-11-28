-- =============================================================================
-- RLS policies for depots.savings_plans
-- Depends on: depots.savings_plans (03-tables/depots/savings_plans.sql),
--             depots.is_depot_member (04-functions/depots/is_depot_member.sql),
--             depots.can_manage_depot (04-functions/depots/can_manage_depot.sql)
-- -----------------------------------------------------------------------------
-- Read: members and the managers of the depot's space. Writes only through
-- the SECURITY DEFINER functions upsert_/update_/delete_savings_plan, which
-- check membership and the monthly budget — no client write policies or
-- grants.
-- =============================================================================

ALTER TABLE depots.savings_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their depot savings plans" ON depots.savings_plans
FOR SELECT TO authenticated
USING (depots.is_depot_member (depot_id)) ;

CREATE POLICY "Space managers can view savings plans"
ON depots.savings_plans FOR SELECT TO authenticated
USING (depots.can_manage_depot(depot_id));
