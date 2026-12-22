const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..", "..");
const sourceDir = path.join(__dirname, "..", "data", "geonames-source");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const citiesMatch = app.match(/let cities = (\[[\s\S]*?\]);\s+const cityIdentity/);
const identitiesMatch = app.match(/const cityIdentity = (\{[\s\S]*?\});\s+const cityById/);
if (!citiesMatch || !identitiesMatch) throw new Error("Could not extract the existing curated city catalog.");
const curatedCities = vm.runInNewContext(`(${citiesMatch[1]})`);
const identities = vm.runInNewContext(`(${identitiesMatch[1]})`);
const faCountries = {
  Iran:"ایران", "United States of America":"ایالات متحده", "United Kingdom":"بریتانیا", France:"فرانسه", Germany:"آلمان", Japan:"ژاپن", "United Arab Emirates":"امارات", Turkey:"ترکیه", Canada:"کانادا", "South Korea":"کره جنوبی", Australia:"استرالیا", China:"چین", India:"هند", Russia:"روسیه", Brazil:"برزیل", Mexico:"مکزیک", Spain:"اسپانیا", Italy:"ایتالیا", Netherlands:"هلند", Sweden:"سوئد", Norway:"نروژ", Switzerland:"سوئیس", "Saudi Arabia":"عربستان سعودی", Egypt:"مصر", "South Africa":"آفریقای جنوبی", Nigeria:"نیجریه", Kenya:"کنیا", Singapore:"سنگاپور", Thailand:"تایلند", Indonesia:"اندونزی", Malaysia:"مالزی", Vietnam:"ویتنام", Philippines:"فیلیپین", Pakistan:"پاکستان", Bangladesh:"بنگلادش", Argentina:"آرژانتین", Chile:"شیلی", Colombia:"کلمبیا", Peru:"پرو", "New Zealand":"نیوزیلند", Greece:"یونان", Poland:"لهستان", Ukraine:"اوکراین", Portugal:"پرتغال", Ireland:"ایرلند", Austria:"اتریش", Belgium:"بلژیک"
};
const normalize = value => String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const countryLines = fs.readFileSync(path.join(sourceDir, "countryInfo.txt"), "utf8").split(/\r?\n/).filter(line => line && !line.startsWith("#"));
const countryInfo = new Map(countryLines.map(line => {
  const f = line.split("\t");
  return [f[0], { id:f[0], alpha3:f[1], numeric_code:f[2].padStart(3,"0"), name_en:f[4], capital:f[5] }];
}));
const topology = JSON.parse(fs.readFileSync(path.join(root, "node_modules", "world-atlas", "countries-110m.json"), "utf8"));
const mapNumericCodes = new Set(topology.objects.countries.geometries.map(g => String(g.id).padStart(3,"0")));
const countries = [...countryInfo.values()].filter(country => mapNumericCodes.has(country.numeric_code)).map(country => ({
  id:country.id, numeric_code:country.numeric_code, name_en:country.name_en,
  display_names:faCountries[country.name_en] ? { fa:faCountries[country.name_en] } : {}
})).sort((a,b) => a.name_en.localeCompare(b.name_en, "en"));
const countryCodes = new Set(countries.map(country => country.id));
const geonamesRows = fs.readFileSync(path.join(sourceDir, "cities15000.txt"), "utf8").split(/\r?\n/).filter(Boolean).map(line => {
  const f = line.split("\t");
  return { geoname_id:f[0], name:f[1], ascii_name:f[2], latitude:Number(f[4]), longitude:Number(f[5]), feature_code:f[7], country_code:f[8], population:Number(f[14] || 0) };
}).filter(city => countryCodes.has(city.country_code) && Number.isFinite(city.latitude) && Number.isFinite(city.longitude) && city.latitude >= -90 && city.latitude <= 90 && city.longitude >= -180 && city.longitude <= 180);
const cities = [];
const cityKeys = new Set();
for (const city of curatedCities) {
  const identity = identities[city.name];
  if (!identity || !countryCodes.has(identity[0])) continue;
  const slug = identity[1].normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  const id = identity[0] + "-" + slug;
  cities.push({ id, country_id:identity[0], name_en:identity[1], display_names:{fa:city.name}, latitude:city.lat, longitude:city.lng });
  cityKeys.add(identity[0] + ":" + normalize(identity[1]));
}
for (const country of countries) {
  const rows = geonamesRows.filter(city => city.country_code === country.id);
  const capital = rows.find(city => normalize(city.ascii_name) === normalize(country.capital) || normalize(city.name) === normalize(country.capital))
    || rows.find(city => city.feature_code === "PPLC")
    || rows.sort((a,b) => b.population - a.population)[0];
  if (!capital) continue;
  const key = country.id + ":" + normalize(capital.ascii_name);
  if (cityKeys.has(key)) continue;
  cities.push({ id:country.id + "-GN-" + capital.geoname_id, country_id:country.id, name_en:capital.ascii_name || capital.name, display_names:{}, latitude:capital.latitude, longitude:capital.longitude });
  cityKeys.add(key);
}
const uuidV5 = value => {
  const namespace = Buffer.from("6ba7b8109dad11d180b400c04fd430c8", "hex");
  const hash = crypto.createHash("sha1").update(namespace).update(value).digest().subarray(0,16);
  hash[6] = (hash[6] & 0x0f) | 0x50; hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString("hex");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
};
const cityByDisplay = new Map(curatedCities.map(city => [city.name, identities[city.name]?.[0] + "-" + identities[city.name]?.[1].toUpperCase().replace(/[^A-Z0-9]+/g,"-").replace(/^-|-$/g,"")]));
const areaSeeds = [
  ["تهران","Freedom Square","میدان آزادی"],["تهران","Milad Tower","برج میلاد"],
  ["اصفهان","Naqsh-e Jahan Square","میدان نقش جهان"],["شیراز","Hafez Tomb","حافظیه"],
  ["نیویورک","Times Square","تایمز اسکوئر"],["نیویورک","Central Park","سنترال پارک"],
  ["لندن","Tower Bridge","پل تاور"],["توکیو","Shibuya Crossing","چهارراه شیبویا"]
];
const areas = areaSeeds.map(([cityName,nameEn,nameFa]) => {
  const city_id = cityByDisplay.get(cityName);
  if (!city_id) throw new Error("Missing city for area seed: " + cityName);
  return { id:uuidV5(city_id + ":landmark:" + nameEn), city_id, category:"landmark", name_en:nameEn, display_names:{fa:nameFa} };
});
const output = {
  metadata:{ source:"GeoNames countryInfo.txt and cities15000.txt; existing Pacawo curated city coordinates and named landmarks", license:"GeoNames CC BY 4.0; curated entries retained from the existing Pacawo application catalog", generated_at:new Date().toISOString(), map_dataset:"world-atlas countries-110m (Natural Earth)", country_count:countries.length, city_count:cities.length, area_count:areas.length },
  countries, cities, areas
};
fs.mkdirSync(path.join(__dirname, "..", "data"), { recursive:true });
fs.writeFileSync(path.join(__dirname, "..", "data", "geography.json"), JSON.stringify(output, null, 2) + "\n", "utf8");
console.log(JSON.stringify({metadata:output.metadata, unmatchedMapCodes:[...mapNumericCodes].filter(code => !countries.some(c => c.numeric_code === code)).sort()} , null, 2));
