# @vritti/country-rules

Each country's rules as data, for browsers and servers alike (ESM and CommonJS, no runtime dependencies).

```ts
import { addressFormat, checkAddress } from '@vritti/country-rules/address';
import { identifierFormats, numberFormat } from '@vritti/country-rules/identifiers';
```

## `/address`

How each of 249 countries writes an address, from Google's address data.

- `addressFormat(countryCode)`: the parts in the country's order (`rows`), which are `required`, their local names
  (State, PIN code, Emirate, …), the postal code pattern and example, and the regions to pick from.
- `checkAddress(input)`: checks an address against its country and returns it tidied, or the issues per part.
- `addressLines(address)`: the lines of an address as its country writes them, with its separators ("Cupertino, CA 95014", "10115 Berlin"), skipping the parts it lacks; the country is left to the caller.
- `addressText(address, { locale?, singleLine? })`: those lines followed by the country named in the reader's language (English by default), one per line or joined with commas; `countryName(code, locale?)` gives the name alone.
- `findRegion`, `isAddressEmpty`, `ADDRESS_MAX_LENGTHS`, `AddressPartValues` and the address types.

## `/identifiers`

How each country's tax registrations, tax IDs, personal and company IDs are checked, stored and displayed (GSTIN, PAN,
VAT numbers, EIN, SSN, Emirates ID, SIREN, LEI, D-U-N-S, …).

- `numberFormat(country, code)`: one format, with `validate` (the stored form or why it is refused), `format` (display),
  `compact`, `example`, `maxLength`, and `regionOf` on formats that name their region (a GSTIN its state).
- `numberFormats(country, kind?)`: a country's formats, international ones included, optionally of one kind.
- `identifierFormats(country, holder)` / `identifierFormat(country, holder, code)`: the formats that identify a person
  or a company there.
- `numberFormatCodes(kind)`, `supportedCountries()`, `isRegionalFormat`, `panOfGstin`, `compactNumber`.

A country is added only from its official specification, with real test numbers in `test/vectors.json`.

## Scripts

```bash
pnpm build             # type-check, then dist/address.* and dist/identifiers.*
pnpm test              # every test, including the published test numbers
pnpm generate:address  # refresh src/address/address-data.json from Google's service
```

See NOTICE.md for the data's license.
