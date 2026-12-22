INSERT INTO permissions (permission_key, description)
VALUES ('inventory:read:location', 'Read precise camera coordinates')
ON CONFLICT (permission_key) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r CROSS JOIN permissions p
WHERE r.role_key IN ('operator', 'administrator')
  AND p.permission_key = 'inventory:read:location'
ON CONFLICT DO NOTHING;
