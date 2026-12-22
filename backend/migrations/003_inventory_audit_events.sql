CREATE TABLE inventory_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  action text NOT NULL CHECK (action IN ('camera.created','camera.updated','camera.deactivated')),
  entity_type text NOT NULL CHECK (entity_type = 'camera'),
  entity_id uuid NOT NULL,
  request_id text NOT NULL,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inventory_audit_org_created_idx
  ON inventory_audit_events (organization_id, created_at DESC);
CREATE INDEX inventory_audit_entity_idx
  ON inventory_audit_events (organization_id, entity_id, created_at DESC);
