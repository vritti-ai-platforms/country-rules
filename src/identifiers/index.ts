import { AT_FORMATS } from './countries/at';
import { AU_FORMATS } from './countries/au';
import { BE_FORMATS } from './countries/be';
import { BG_FORMATS } from './countries/bg';
import { BR_FORMATS } from './countries/br';
import { CA_FORMATS } from './countries/ca';
import { CH_FORMATS } from './countries/ch';
import { CN_FORMATS } from './countries/cn';
import { CY_FORMATS } from './countries/cy';
import { CZ_FORMATS } from './countries/cz';
import { DE_FORMATS } from './countries/de';
import { DK_FORMATS } from './countries/dk';
import { EE_FORMATS } from './countries/ee';
import { ES_FORMATS } from './countries/es';
import { FI_FORMATS } from './countries/fi';
import { FR_FORMATS } from './countries/fr';
import { GB_FORMATS } from './countries/gb';
import { GCC_FORMATS } from './countries/gcc';
import { GR_FORMATS } from './countries/gr';
import { HR_FORMATS } from './countries/hr';
import { HU_FORMATS } from './countries/hu';
import { IE_FORMATS } from './countries/ie';
import { IN_FORMATS } from './countries/in';
import { INTERNATIONAL_FORMATS } from './countries/international';
import { IT_FORMATS } from './countries/it';
import { JP_FORMATS } from './countries/jp';
import { LT_FORMATS } from './countries/lt';
import { LU_FORMATS } from './countries/lu';
import { LV_FORMATS } from './countries/lv';
import { MT_FORMATS } from './countries/mt';
import { MX_FORMATS } from './countries/mx';
import { NL_FORMATS } from './countries/nl';
import { NO_FORMATS } from './countries/no';
import { NZ_FORMATS } from './countries/nz';
import { PL_FORMATS } from './countries/pl';
import { PT_FORMATS } from './countries/pt';
import { RO_FORMATS } from './countries/ro';
import { SE_FORMATS } from './countries/se';
import { SG_FORMATS } from './countries/sg';
import { SI_FORMATS } from './countries/si';
import { SK_FORMATS } from './countries/sk';
import { TR_FORMATS } from './countries/tr';
import { US_FORMATS } from './countries/us';
import { ZA_FORMATS } from './countries/za';
import {
  type NumberFormat,
  type NumberHolder,
  NumberHolderValues,
  type NumberKind,
  NumberKindValues,
  type RegionalNumberFormat,
} from './types';

export { compactNumber } from './compact';
export { panOfGstin } from './countries/in';
export {
  type NumberCheck,
  type NumberError,
  NumberErrorValues,
  type NumberFormat,
  type NumberHolder,
  NumberHolderValues,
  type NumberKind,
  NumberKindValues,
  type RegionalNumberFormat,
} from './types';

const FORMATS: readonly NumberFormat[] = [
  ...IN_FORMATS,
  ...AT_FORMATS,
  ...BE_FORMATS,
  ...BG_FORMATS,
  ...CY_FORMATS,
  ...CZ_FORMATS,
  ...DE_FORMATS,
  ...DK_FORMATS,
  ...EE_FORMATS,
  ...ES_FORMATS,
  ...FI_FORMATS,
  ...FR_FORMATS,
  ...GR_FORMATS,
  ...HR_FORMATS,
  ...HU_FORMATS,
  ...IE_FORMATS,
  ...IT_FORMATS,
  ...LT_FORMATS,
  ...LU_FORMATS,
  ...LV_FORMATS,
  ...MT_FORMATS,
  ...NL_FORMATS,
  ...PL_FORMATS,
  ...PT_FORMATS,
  ...RO_FORMATS,
  ...SE_FORMATS,
  ...SI_FORMATS,
  ...SK_FORMATS,
  ...GB_FORMATS,
  ...US_FORMATS,
  ...AU_FORMATS,
  ...BR_FORMATS,
  ...CA_FORMATS,
  ...CH_FORMATS,
  ...CN_FORMATS,
  ...JP_FORMATS,
  ...MX_FORMATS,
  ...NO_FORMATS,
  ...NZ_FORMATS,
  ...SG_FORMATS,
  ...TR_FORMATS,
  ...ZA_FORMATS,
  ...GCC_FORMATS,
  ...INTERNATIONAL_FORMATS,
];

// Lists the formats used in a country, international ones included, optionally only those of one kind
export function numberFormats(country: string, kind?: NumberKind): NumberFormat[] {
  return FORMATS.filter(
    (format) => (format.country === country || format.country === null) && (!kind || format.kinds.includes(kind)),
  );
}

// Whether a format identifies its holder: a person by a personal number or a tax number not only businesses get, a
// company by a company number or a tax number not only people get
function identifies(format: NumberFormat, holder: NumberHolder): boolean {
  const { kinds } = format;
  const taxId = kinds.includes(NumberKindValues.TAX_ID);
  if (holder === NumberHolderValues.COMPANY) {
    return kinds.includes(NumberKindValues.COMPANY_ID) || (taxId && !kinds.includes(NumberKindValues.PERSON_ID));
  }
  return kinds.includes(NumberKindValues.PERSON_ID) || (taxId && !kinds.includes(NumberKindValues.COMPANY_ID));
}

// Lists the formats that identify a person or a company in a country (PAN and Aadhaar for a person in India; PAN, LEI
// and D-U-N-S for a company there), international ones included
export function identifierFormats(country: string, holder: NumberHolder): NumberFormat[] {
  return numberFormats(country).filter((format) => identifies(format, holder));
}

// Finds a format that identifies a person or a company in a country by its code
export function identifierFormat(country: string, holder: NumberHolder, code: string): NumberFormat | undefined {
  return identifierFormats(country, holder).find((format) => format.code === code);
}

// Lists every format code of a kind, in any country, each once
export function numberFormatCodes(kind: NumberKind): string[] {
  return [...new Set(FORMATS.filter((format) => format.kinds.includes(kind)).map((format) => format.code))];
}

// Finds a format used in a country by its code, an international one included
export function numberFormat(country: string, code: string): NumberFormat | undefined {
  return FORMATS.find((format) => (format.country === country || format.country === null) && format.code === code);
}

// Lists the countries with at least one format of their own
export function supportedCountries(): string[] {
  return [...new Set(FORMATS.flatMap((format) => (format.country ? [format.country] : [])))].sort();
}

// Tells whether a format names the region its numbers are issued in
export function isRegionalFormat(format: NumberFormat): format is RegionalNumberFormat {
  return 'regionOf' in format;
}
