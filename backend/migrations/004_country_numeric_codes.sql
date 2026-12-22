ALTER TABLE countries
  ADD COLUMN numeric_code char(3);

ALTER TABLE countries
  ADD CONSTRAINT countries_numeric_code_format_check
  CHECK (numeric_code IS NULL OR numeric_code ~ '^[0-9]{3}$');

CREATE UNIQUE INDEX countries_numeric_code_unique_idx
  ON countries (numeric_code)
  WHERE numeric_code IS NOT NULL;
