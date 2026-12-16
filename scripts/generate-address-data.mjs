// Generates `lib/address/address-data.json`, the per-country address formats read by lib/address and AddressField.
//
// Run MANUALLY to pick up changes to Google's data:
//   node scripts/generate-address-data.mjs
// It is intentionally NOT wired into pre/postinstall.
//
// Source: Google's Address Data Service (the metadata behind libaddressinput and Chrome's autofill), one JSON document
// per country at https://chromium-i18n.appspot.com/ssl-address/data/<CC>. The data is licensed CC-BY 4.0
// (https://github.com/google/libaddressinput), so the output names its source.
//
// Kept per country: the layout (latin `lfmt` where the country has one, else `fmt`), the required parts, the postal
// code pattern with one example, the names of the region / postal code / locality / sub-locality fields, and the
// first-level regions (latin name where given, ISO 3166-2 code, postal code prefix). Countries without data are left
// out and fall back to Google's defaults (address line and city).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVICE = 'https://chromium-i18n.appspot.com/ssl-address/data';
const OUTPUT = path.join(__dirname, '../src/address/address-data.json');
const CONCURRENCY = 16;

// The countries the service holds data for, from its root document ("AC~AD~AE~…")
const root = await (await fetch(SERVICE)).json();
const codes = root.countries.split('~');

// Fetches one country's document; null when the service has none
async function fetchCountry(code) {
  const response = await fetch(`${SERVICE}/${code}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${code}: HTTP ${response.status}`);
  const data = await response.json();
  return data.key ? data : null;
}

// Splits a ~-separated list, padded to the region count
function column(data, field, count) {
  const values = data[field] ? data[field].split('~') : [];
  return Array.from({ length: count }, (_, i) => values[i] ?? '');
}

// Keeps the parts of a country's document the address rules read
function prune(data) {
  const entry = {};
  const format = data.lfmt ?? data.fmt;
  if (format) entry.format = format;
  if (data.require) entry.require = data.require;
  if (data.zip) {
    entry.postalCode = data.zip;
    entry.postalCodeExample = data.zipex.split(',')[0];
  }
  if (data.zip_name_type) entry.postalCodeName = data.zip_name_type;
  if (data.state_name_type) entry.regionName = data.state_name_type;
  if (data.locality_name_type) entry.localityName = data.locality_name_type;
  if (data.sublocality_name_type) entry.sublocalityName = data.sublocality_name_type;
  if (data.sub_keys) {
    const keys = data.sub_keys.split('~');
    const names = column(data, 'sub_names', keys.length);
    const latinNames = column(data, 'sub_lnames', keys.length);
    const isoCodes = column(data, 'sub_isoids', keys.length);
    const prefixes = column(data, 'sub_zips', keys.length);
    entry.regions = keys.map((key, i) => {
      const region = { value: latinNames[i] || key, label: latinNames[i] || names[i] || key };
      if (isoCodes[i]) region.isoCode = isoCodes[i];
      if (prefixes[i]) region.postalCodePrefix = prefixes[i];
      return region;
    });
  }
  return entry;
}

const countries = {};
const missing = [];
for (let i = 0; i < codes.length; i += CONCURRENCY) {
  const batch = codes.slice(i, i + CONCURRENCY);
  const documents = await Promise.all(batch.map(fetchCountry));
  batch.forEach((code, j) => {
    if (documents[j]) countries[code] = prune(documents[j]);
    else missing.push(code);
  });
}

const output = {
  source: `${SERVICE} (Google Address Data Service)`,
  license: 'CC-BY 4.0',
  generatedAt: new Date().toISOString().slice(0, 10),
  countries,
};
fs.writeFileSync(OUTPUT, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${Object.keys(countries).length} countries to ${path.relative(process.cwd(), OUTPUT)}`);
if (missing.length > 0) console.log(`No data (Google defaults apply): ${missing.join(', ')}`);
