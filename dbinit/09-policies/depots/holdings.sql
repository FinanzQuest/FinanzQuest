-- =============================================================================
-- RLS for depots.holdings
-- -----------------------------------------------------------------------------
-- Read: depot members and the managers of the depot's space
-- (depots.can_manage_depot). No write policies: only the SECURITY DEFINER
-- transaction trigger writes this table.
-- =============================================================================

ALTER TABLE depots.holdings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their depot holdings" ON depots.holdings
FOR SELECT TO authenticated
USING (depots.is_depot_member(depot_id));

CREATE POLICY "Space managers can view holdings" ON depots.holdings
FOR SELECT TO authenticated
USING (depots.can_manage_depot(depot_id));
