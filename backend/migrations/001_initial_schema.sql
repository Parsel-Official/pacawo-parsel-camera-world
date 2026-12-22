CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 160),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key text NOT NULL UNIQUE,
  description text NOT NULL
);
CREATE TABLE permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_key text NOT NULL UNIQUE,
  description text NOT NULL
);
CREATE TABLE role_permissions (
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);
CREATE TABLE organization_memberships (
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES roles(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, organization_id)
);
CREATE TABLE api_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  user_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  label text NOT NULL DEFAULT 'API token',
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, organization_id)
    REFERENCES organization_memberships(user_id, organization_id) ON DELETE CASCADE
);
CREATE TABLE countries (
  id char(2) PRIMARY KEY CHECK (id ~ '^[A-Z]{2}$'),
  name_en text NOT NULL,
  display_names jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(display_names) = 'object'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive'))
);
CREATE TABLE cities (
  id text PRIMARY KEY CHECK (id ~ '^[A-Z]{2}-[A-Z0-9]+(-[A-Z0-9]+)*$'),
  country_id char(2) NOT NULL REFERENCES countries(id),
  name_en text NOT NULL,
  display_names jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(display_names) = 'object'),
  latitude double precision CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  UNIQUE (id, country_id)
);
CREATE TABLE areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id text NOT NULL REFERENCES cities(id),
  category text NOT NULL CHECK (category IN ('district','street','landmark','facility','other')),
  name_en text NOT NULL,
  display_names jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(display_names) = 'object'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  UNIQUE (id, city_id)
);
CREATE TABLE cameras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  city_id text NOT NULL REFERENCES cities(id),
  area_id uuid,
  name_en text NOT NULL,
  display_names jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(display_names) = 'object'),
  latitude double precision CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  operational_status text NOT NULL DEFAULT 'active' CHECK (operational_status IN ('active','inactive','maintenance')),
  connectivity_status text NOT NULL DEFAULT 'unknown' CHECK (connectivity_status IN ('online','offline','unknown')),
  source_type text NOT NULL DEFAULT 'demo' CHECK (source_type IN ('managed','partner','demo')),
  source_reference text,
  verified_at timestamptz,
  verified_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (area_id, city_id) REFERENCES areas(id, city_id),
  UNIQUE (id, organization_id)
);

CREATE INDEX cameras_org_city_id_idx ON cameras (organization_id, city_id, id);
CREATE INDEX cameras_org_city_status_idx ON cameras (organization_id, city_id, operational_status, connectivity_status);
CREATE INDEX cameras_area_idx ON cameras (area_id) WHERE area_id IS NOT NULL;
CREATE INDEX api_tokens_user_org_idx ON api_tokens (user_id, organization_id) WHERE revoked_at IS NULL;

INSERT INTO permissions (permission_key, description) VALUES
  ('inventory:read', 'Read organization camera inventory'),
  ('inventory:write', 'Create and update organization camera inventory'),
  ('organization:admin', 'Manage organization membership and roles'),
  ('audit:read', 'Read organization audit events')
ON CONFLICT (permission_key) DO NOTHING;
INSERT INTO roles (role_key, description) VALUES
  ('inventory_reader', 'Read-only inventory access'),
  ('operator', 'Inventory operator'),
  ('administrator', 'Organization administrator'),
  ('auditor', 'Read-only inventory and audit access')
ON CONFLICT (role_key) DO NOTHING;
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE
  (r.role_key = 'inventory_reader' AND p.permission_key = 'inventory:read')
  OR (r.role_key = 'operator' AND p.permission_key IN ('inventory:read','inventory:write'))
  OR (r.role_key = 'administrator' AND p.permission_key IN ('inventory:read','inventory:write','organization:admin','audit:read'))
  OR (r.role_key = 'auditor' AND p.permission_key IN ('inventory:read','audit:read'))
ON CONFLICT DO NOTHING;
