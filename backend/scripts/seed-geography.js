import pg from "pg";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const dataUrl = new URL("../data/geography.json", import.meta.url);
const snapshot = JSON.parse(await readFile(fileURLToPath(dataUrl), "utf8"));

if (!Array.isArray(snapshot.countries) || !Array.isArray(snapshot.cities) || !Array.isArray(snapshot.areas)) {
  throw new Error("The geography snapshot has an invalid structure.");
}
for (const country of snapshot.countries) {
  if (!/^[A-Z]{2}$/.test(country.id) || !/^\d{3}$/.test(country.numeric_code) || !country.name_en) {
    throw new Error("Invalid country record in geography snapshot: " + country.id);
  }
}
for (const city of snapshot.cities) {
  if (!/^[A-Z]{2}-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(city.id) || !/^[A-Z]{2}$/.test(city.country_id) ||
      !city.name_en || !Number.isFinite(city.latitude) || city.latitude < -90 || city.latitude > 90 ||
      !Number.isFinite(city.longitude) || city.longitude < -180 || city.longitude > 180) {
    throw new Error("Invalid city record in geography snapshot: " + city.id);
  }
}
for (const area of snapshot.areas) {
  if (!/^[0-9a-f-]{36}$/i.test(area.id) || !area.city_id || !["district", "street", "landmark", "facility", "other"].includes(area.category) || !area.name_en) {
    throw new Error("Invalid area record in geography snapshot: " + area.id);
  }
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : false,
  max: 2,
  application_name: "pacawo-geography-seeder"
});
const client = await pool.connect();
try {
  await client.query("BEGIN");
  for (const country of snapshot.countries) {
    await client.query(
      `INSERT INTO countries (id, numeric_code, name_en, display_names, status)
       VALUES ($1,$2,$3,$4,'active')
       ON CONFLICT (id) DO UPDATE SET
         numeric_code = EXCLUDED.numeric_code,
         name_en = EXCLUDED.name_en,
         display_names = EXCLUDED.display_names,
         status = 'active'`,
      [country.id, country.numeric_code, country.name_en, country.display_names ?? {}]
    );
  }
  for (const city of snapshot.cities) {
    await client.query(
      `INSERT INTO cities (id, country_id, name_en, display_names, latitude, longitude, status)
       VALUES ($1,$2,$3,$4,$5,$6,'active')
       ON CONFLICT (id) DO UPDATE SET
         country_id = EXCLUDED.country_id,
         name_en = EXCLUDED.name_en,
         display_names = EXCLUDED.display_names,
         latitude = EXCLUDED.latitude,
         longitude = EXCLUDED.longitude,
         status = 'active'`,
      [city.id, city.country_id, city.name_en, city.display_names ?? {}, city.latitude, city.longitude]
    );
  }
  for (const area of snapshot.areas) {
    await client.query(
      `INSERT INTO areas (id, city_id, category, name_en, display_names, status)
       VALUES ($1,$2,$3,$4,$5,'active')
       ON CONFLICT (id) DO UPDATE SET
         city_id = EXCLUDED.city_id,
         category = EXCLUDED.category,
         name_en = EXCLUDED.name_en,
         display_names = EXCLUDED.display_names,
         status = 'active'`,
      [area.id, area.city_id, area.category, area.name_en, area.display_names ?? {}]
    );
  }
  await client.query("COMMIT");
  process.stdout.write(`Geography seeded: ${snapshot.countries.length} countries, ${snapshot.cities.length} cities, ${snapshot.areas.length} named places.\n`);
  process.stdout.write(`Dataset: ${snapshot.metadata?.source ?? "unknown"}; license: ${snapshot.metadata?.license ?? "unspecified"}.\n`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  client.release();
  await pool.end();
}
