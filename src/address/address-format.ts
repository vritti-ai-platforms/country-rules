import addressData from './address-data.json';

export const AddressPartValues = {
  LINE1: 'line1',
  LINE2: 'line2',
  DEPENDENT_LOCALITY: 'dependentLocality',
  CITY: 'city',
  REGION: 'region',
  POSTAL_CODE: 'postalCode',
} as const;

export type AddressPart = (typeof AddressPartValues)[keyof typeof AddressPartValues];

// An address as it is typed: every part may still be empty
export interface AddressInput {
  countryCode?: string;
  line1?: string;
  line2?: string;
  dependentLocality?: string;
  city?: string;
  region?: string;
  postalCode?: string;
}

// A checked address: trimmed, only the parts its country uses, the postal code upper-cased, the region as listed
export interface Address {
  countryCode: string;
  line1: string;
  line2?: string;
  dependentLocality?: string;
  city?: string;
  region?: string;
  postalCode?: string;
}

export interface AddressRegion {
  // What is stored: the region's key in Google's data (its latin name, or its usual abbreviation such as CA)
  value: string;
  label: string;
  isoCode?: string;
  // Matches the start of the region's postal codes
  postalCodePrefix?: string;
}

export interface AddressPartName {
  // Shown on the field, e.g. "PIN code"
  label: string;
  // Read in the middle of a sentence, e.g. "a PIN code", "an Eircode"
  phrase: string;
  // Read after "This", e.g. "PIN code", "postal code"
  noun: string;
}

export interface AddressFormat {
  countryCode: string;
  // The parts in the country's own order, one array per row
  rows: AddressPart[][];
  required: AddressPart[];
  names: Record<AddressPart, AddressPartName>;
  postalCode?: { pattern: RegExp; example: string };
  // The first-level regions to pick from; empty where the region is typed
  regions: AddressRegion[];
}

interface CountryData {
  format?: string;
  require?: string;
  postalCode?: string;
  postalCodeExample?: string;
  postalCodeName?: string;
  regionName?: string;
  localityName?: string;
  sublocalityName?: string;
  regions?: AddressRegion[];
}

const COUNTRIES: Record<string, CountryData> = addressData.countries;

// Google's defaults for a country without its own value
const DEFAULT_FORMAT = '%N%n%O%n%A%n%C';
const DEFAULT_REQUIRE = 'AC';

const TOKEN_PARTS: Record<string, AddressPart[]> = {
  A: [AddressPartValues.LINE1, AddressPartValues.LINE2],
  D: [AddressPartValues.DEPENDENT_LOCALITY],
  C: [AddressPartValues.CITY],
  S: [AddressPartValues.REGION],
  Z: [AddressPartValues.POSTAL_CODE],
};

const REQUIRED_PARTS: Record<string, AddressPart> = {
  A: AddressPartValues.LINE1,
  D: AddressPartValues.DEPENDENT_LOCALITY,
  C: AddressPartValues.CITY,
  S: AddressPartValues.REGION,
  Z: AddressPartValues.POSTAL_CODE,
};

function name(label: string, article: 'a' | 'an', noun = label.toLowerCase()): AddressPartName {
  return { label, phrase: `${article} ${noun}`, noun };
}

const LINE_NAMES = {
  line1: name('Address line 1', 'an', 'address line 1'),
  line2: name('Address line 2', 'an', 'address line 2'),
};

const REGION_NAMES: Record<string, AddressPartName> = {
  area: name('Area', 'an'),
  county: name('County', 'a'),
  department: name('Department', 'a'),
  district: name('District', 'a'),
  do_si: name('Do/Si', 'a'),
  emirate: name('Emirate', 'an'),
  island: name('Island', 'an'),
  oblast: name('Oblast', 'an'),
  parish: name('Parish', 'a'),
  prefecture: name('Prefecture', 'a'),
  province: name('Province', 'a'),
  state: name('State', 'a'),
};

const POSTAL_CODE_NAMES: Record<string, AddressPartName> = {
  eircode: name('Eircode', 'an', 'Eircode'),
  pin: name('PIN code', 'a', 'PIN code'),
  postal: name('Postal code', 'a'),
  zip: name('ZIP code', 'a', 'ZIP code'),
};

const LOCALITY_NAMES: Record<string, AddressPartName> = {
  city: name('City', 'a'),
  district: name('District', 'a'),
  post_town: name('Post town', 'a'),
  suburb: name('Suburb', 'a'),
};

const SUBLOCALITY_NAMES: Record<string, AddressPartName> = {
  district: name('District', 'a'),
  neighborhood: name('Neighborhood', 'a'),
  suburb: name('Suburb', 'a'),
  townland: name('Townland', 'a'),
  village_township: name('Village / township', 'a'),
};

// Reads a format string ("%N%n%O%n%A%n%Z %C") into rows of parts: the address lines take a row each, the name,
// organisation and parts this field doesn't hold are left out
function layoutRows(format: string): AddressPart[][] {
  const rows: AddressPart[][] = [];
  for (const line of format.split('%n')) {
    const row: AddressPart[] = [];
    for (const [, token] of line.matchAll(/%(.)/g)) {
      if (token === 'A') rows.push([AddressPartValues.LINE1], [AddressPartValues.LINE2]);
      else row.push(...(TOKEN_PARTS[token] ?? []));
    }
    if (row.length > 0) rows.push(row);
  }
  return rows;
}

// The country's format string ("%N%n%O%n%A%n%Z %C"), or Google's default for a country without one
export function countryLayout(countryCode: string): string {
  return COUNTRIES[countryCode.toUpperCase()]?.format ?? DEFAULT_FORMAT;
}

// The address layout, rules and regions of a country, from Google's address data; a country without data gets
// Google's defaults (address lines and a required city)
export function addressFormat(countryCode: string): AddressFormat {
  const code = countryCode.toUpperCase();
  const data = COUNTRIES[code] ?? {};
  const rows = layoutRows(countryLayout(code));
  const used = new Set(rows.flat());
  // Google requires the street address (A) in every country; it is kept required even if the data ever drops it
  const letters = new Set(['A', ...(data.require ?? DEFAULT_REQUIRE)]);
  const required = [...letters]
    .map((letter) => REQUIRED_PARTS[letter])
    .filter((part) => part !== undefined && used.has(part));

  return {
    countryCode: code,
    rows,
    required,
    names: {
      ...LINE_NAMES,
      dependentLocality: SUBLOCALITY_NAMES[data.sublocalityName ?? 'suburb'],
      city: LOCALITY_NAMES[data.localityName ?? 'city'],
      region: REGION_NAMES[data.regionName ?? 'province'],
      postalCode: POSTAL_CODE_NAMES[data.postalCodeName ?? 'postal'],
    },
    postalCode:
      data.postalCode && data.postalCodeExample
        ? { pattern: new RegExp(`^(?:${data.postalCode})$`, 'i'), example: data.postalCodeExample }
        : undefined,
    regions: data.regions ?? [],
  };
}

// The listed region a typed value names, by its stored value, its name or its ISO code
export function findRegion(format: AddressFormat, value: string): AddressRegion | undefined {
  const wanted = value.trim().toUpperCase();
  return format.regions.find(
    (region) =>
      region.value.toUpperCase() === wanted ||
      region.label.toUpperCase() === wanted ||
      region.isoCode?.toUpperCase() === wanted,
  );
}
