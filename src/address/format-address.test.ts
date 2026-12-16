import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAddress } from './format-address';

describe('formatAddress', () => {
  it('lays the parts out as the country writes them, with its separators', () => {
    assert.deepEqual(
      formatAddress({
        countryCode: 'US',
        line1: '1 Infinite Loop',
        city: 'Cupertino',
        region: 'CA',
        postalCode: '95014',
      }),
      ['1 Infinite Loop', 'Cupertino, CA 95014'],
    );
    assert.deepEqual(
      formatAddress({ countryCode: 'DE', line1: 'Unter den Linden 1', city: 'Berlin', postalCode: '10115' }),
      ['Unter den Linden 1', '10115 Berlin'],
    );
    assert.deepEqual(
      formatAddress({
        countryCode: 'BR',
        line1: 'Av. Paulista, 1000',
        dependentLocality: 'Bela Vista',
        city: 'São Paulo',
        region: 'SP',
        postalCode: '01310-100',
      }),
      ['Av. Paulista, 1000', 'Bela Vista', 'São Paulo-SP', '01310-100'],
    );
  });

  it('gives each address line a line of its own', () => {
    assert.deepEqual(
      formatAddress({
        countryCode: 'IN',
        line1: 'Plot 12, Road 3',
        line2: 'Banjara Hills',
        city: 'Hyderabad',
        region: 'Telangana',
        postalCode: '500034',
      }),
      ['Plot 12, Road 3', 'Banjara Hills', 'Hyderabad 500034', 'Telangana'],
    );
  });

  it('drops a separator whose part is missing', () => {
    assert.deepEqual(formatAddress({ countryCode: 'US', line1: '1 Main St', city: 'Springfield', region: 'IL' }), [
      '1 Main St',
      'Springfield, IL',
    ]);
    assert.deepEqual(formatAddress({ countryCode: 'US', line1: '1 Main St', region: 'IL', postalCode: '62701' }), [
      '1 Main St',
      'IL 62701',
    ]);
  });

  it('keeps text after the address lines on the last of them', () => {
    assert.deepEqual(formatAddress({ countryCode: 'JP', line1: '1-1 Chiyoda', line2: 'Chiyoda-ku', region: 'Tokyo' }), [
      '1-1 Chiyoda',
      'Chiyoda-ku, Tokyo',
    ]);
  });

  it("uses Google's default layout for a country without one", () => {
    assert.deepEqual(formatAddress({ countryCode: 'AQ', line1: 'McMurdo Station', city: 'Ross Island' }), [
      'McMurdo Station',
      'Ross Island',
    ]);
  });
});
