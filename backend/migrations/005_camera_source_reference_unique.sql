CREATE UNIQUE INDEX cameras_org_source_reference_unique_idx
  ON cameras (organization_id, source_type, lower(source_reference))
  WHERE source_reference IS NOT NULL;
