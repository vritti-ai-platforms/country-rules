import {
  type Address,
  type AddressFormat,
  type AddressInput,
  type AddressPart,
  AddressPartValues,
  addressFormat,
  findRegion,
} from './address-format';

export interface AddressIssue {
  part: AddressPart | 'countryCode';
  message: string;
}

export type AddressCheck = { valid: true; address: Address } | { valid: false; issues: AddressIssue[] };

// The longest each part may be
export const ADDRESS_MAX_LENGTHS: Record<AddressPart, number> = {
  line1: 255,
  line2: 255,
  dependentLocality: 120,
  city: 120,
  region: 120,
  postalCode: 20,
};

const PARTS = Object.values(AddressPartValues);

function trimmed(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text ? text : undefined;
}

// Tells whether nothing but the country has been filled in
export function isAddressEmpty(input: AddressInput | undefined): boolean {
  return !input || PARTS.every((part) => !trimmed(input[part]));
}

// A postal code upper-cased with single spaces, its spaces dropped when only that fits the country's format (500 001 in
// India, where codes have none; SW1A 2AA keeps its space)
function tidyPostalCode(value: string, format: AddressFormat): string {
  const spaced = value.replace(/\s+/g, ' ').toUpperCase();
  const pattern = format.postalCode?.pattern;
  if (!pattern || pattern.test(spaced)) return spaced;
  const unspaced = spaced.replace(/ /g, '');
  return pattern.test(unspaced) ? unspaced : spaced;
}

// The parts the country uses, trimmed, the postal code tidied (see tidyPostalCode) and a listed region as stored
function tidyParts(input: AddressInput, format: AddressFormat): Partial<Record<AddressPart, string>> {
  const used = new Set(format.rows.flat());
  const parts: Partial<Record<AddressPart, string>> = {};
  for (const part of PARTS) {
    const value = trimmed(input[part]);
    if (value && used.has(part)) parts[part] = value;
  }
  if (parts.postalCode) parts.postalCode = tidyPostalCode(parts.postalCode, format);
  if (parts.region) parts.region = findRegion(format, parts.region)?.value ?? parts.region;
  return parts;
}

// What is wrong with the parts of an address in its country: missing required parts, parts too long, a postal code
// not in the country's format or not in the chosen region, a region not on the country's list
function partIssues(parts: Partial<Record<AddressPart, string>>, format: AddressFormat): AddressIssue[] {
  const issues: AddressIssue[] = [];
  const { names } = format;

  for (const part of format.required) {
    if (!parts[part]) issues.push({ part, message: `${names[part].label} is required` });
  }
  for (const part of PARTS) {
    const value = parts[part];
    if (value && value.length > ADDRESS_MAX_LENGTHS[part]) {
      issues.push({ part, message: `${names[part].label} must be at most ${ADDRESS_MAX_LENGTHS[part]} characters` });
    }
  }

  const region = parts.region && format.regions.length > 0 ? findRegion(format, parts.region) : undefined;
  if (parts.region && format.regions.length > 0 && !region) {
    issues.push({ part: AddressPartValues.REGION, message: `Select ${names.region.phrase} from the list` });
  }

  const { postalCode } = parts;
  if (postalCode && format.postalCode) {
    if (!format.postalCode.pattern.test(postalCode)) {
      issues.push({
        part: AddressPartValues.POSTAL_CODE,
        message: `Enter ${names.postalCode.phrase} like ${format.postalCode.example}`,
      });
    } else if (region?.postalCodePrefix && !new RegExp(`^(?:${region.postalCodePrefix})`, 'i').test(postalCode)) {
      issues.push({
        part: AddressPartValues.POSTAL_CODE,
        message: `This ${names.postalCode.noun} is not in ${region.label}`,
      });
    }
  }

  return issues;
}

// Checks an address against its country's rules; a valid one comes back tidied (see Address)
export function checkAddress(input: AddressInput): AddressCheck {
  const countryCode = trimmed(input.countryCode)?.toUpperCase();
  if (!countryCode) return { valid: false, issues: [{ part: 'countryCode', message: 'Country is required' }] };

  const format = addressFormat(countryCode);
  const parts = tidyParts(input, format);
  const issues = partIssues(parts, format);
  const { line1 } = parts;
  // Every country requires the first address line, so a missing one is already among the issues
  if (!line1 || issues.length > 0) return { valid: false, issues };

  return { valid: true, address: { ...parts, countryCode, line1 } };
}
