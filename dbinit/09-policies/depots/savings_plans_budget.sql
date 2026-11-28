-- =============================================================================
-- RLS policies for depots.savings_plans_budget
-- Depends on: depots.savings_plans_budget (03-tables/depots/savings_plans_budget.sql),
--             depots.is_depot_member (04-functions/depots/is_depot_member.sql),
--             depots.can_manage_depot (04-functions/depots/can_manage_depot.sql)
-- -----------------------------------------------------------------------------
-- Read: members. Read/grant/update: the managers of the depot's space
-- (depots.change_budget runs as the caller, so these policies gate it).
-- =============================================================================

ALTER TABLE depots.savings_plans_budget ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their budget" ON depots.savings_plans_budget
FOR SELECT TO authenticated
USING (depots.is_depot_member(depot_id));

CREATE POLICY "Space managers can read budgets" ON depots.savings_plans_budget
FOR SELECT TO authenticated
USING (depots.can_manage_depot(depot_id));

CREATE POLICY "Space managers can grant budget" ON depots.savings_plans_budget
FOR INSERT TO authenticated
WITH CHECK (depots.can_manage_depot(depot_id));

CREATE POLICY "Space managers can update budgets" ON depots.savings_plans_budget
FOR UPDATE TO authenticated
USING (depots.can_manage_depot(depot_id))
WITH CHECK (depots.can_manage_depot(depot_id));
