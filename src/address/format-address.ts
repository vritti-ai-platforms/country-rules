import { type Address, countryLayout } from './address-format';

type Piece = { text: string } | { value: string | undefined };

// Where the address lines go while a row is laid out; they are put back afterwards, one line each
const LINES_MARK = '\u0000';

// The parts of an address a format token stands for; the recipient and organisation (%N, %O) are not part of it
function tokenValue(token: string, address: Address): string | undefined {
  switch (token) {
    case 'A':
      return LINES_MARK;
    case 'D':
      return address.dependentLocality;
    case 'C':
      return address.city;
    case 'S':
      return address.region;
    case 'Z':
      return address.postalCode;
    default:
      return undefined;
  }
}

// Splits one row of a format ("%C, %S %Z") into the parts it names and the text between them
function rowPieces(row: string, address: Address): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  for (const match of row.matchAll(/%(.)/g)) {
    if (match.index > at) pieces.push({ text: row.slice(at, match.index) });
    pieces.push({ value: tokenValue(match[1], address)?.trim() || undefined });
    at = match.index + match[0].length;
  }
  if (at < row.length) pieces.push({ text: row.slice(at) });
  return pieces;
}

// Joins a row's parts, keeping the text between two parts only when both are there ("Cupertino, CA" but not ", CA")
function joinRow(pieces: Piece[]): string {
  const parts = pieces.flatMap((piece, index) =>
    'value' in piece ? [{ index, filled: piece.value !== undefined }] : [],
  );
  let row = '';
  pieces.forEach((piece, index) => {
    if ('value' in piece) {
      row += piece.value ?? '';
      return;
    }
    const before = parts.filter((part) => part.index < index).pop();
    const after = parts.find((part) => part.index > index);
    if ((before || after) && (before?.filled ?? true) && (after?.filled ?? true)) row += piece.text;
  });
  return row.trim();
}

// The lines of an address as its country writes them: its parts in the country's order with the country's own
// separators ("Cupertino, CA 95014", "10115 Berlin", "São Paulo-SP"), skipping parts it lacks; the country itself is
// left to the caller, who names it in the reader's language
export function formatAddress(address: Address): string[] {
  const addressLines = [address.line1, address.line2]
    .map((line) => line?.trim())
    .filter(Boolean)
    .join('\n');
  return countryLayout(address.countryCode)
    .split('%n')
    .map((row) => joinRow(rowPieces(row, address)))
    .join('\n')
    .replace(LINES_MARK, addressLines)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}
