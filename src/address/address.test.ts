import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import addressData from './address-data.json';
import { addressFormat } from './address-format';
import { type AddressCheck, checkAddress, isAddressEmpty } from './check-address';

function issuesOf(check: AddressCheck) {
  return check.valid ? [] : check.issues.map((issue) => `${issue.part}: ${issue.message}`);
}

describe('addressFormat', () => {
  it('lays out parts in the country order, address lines first', () => {
    assert.deepEqual(addressFormat('IN').rows, [['line1'], ['line2'], ['city', 'postalCode'], ['region']]);
    assert.deepEqual(addressFormat('DE').rows, [['line1'], ['line2'], ['postalCode', 'city']]);
    assert.deepEqual(addressFormat('JP').rows, [['line1'], ['line2'], ['region'], ['postalCode']]);
    assert.deepEqual(addressFormat('AE').rows, [['line1'], ['line2'], ['region']]);
  });

  it('names the parts the way the country does', () => {
    assert.equal(addressFormat('IN').names.postalCode.label, 'PIN code');
    assert.equal(addressFormat('US').names.postalCode.label, 'ZIP code');
    assert.equal(addressFormat('IE').names.postalCode.phrase, 'an Eircode');
    assert.equal(addressFormat('AE').names.region.label, 'Emirate');
    assert.equal(addressFormat('GB').names.city.label, 'Post town');
    assert.equal(addressFormat('DE').names.postalCode.label, 'Postal code');
  });

  it('reads the required parts', () => {
    assert.deepEqual(addressFormat('IN').required, ['line1', 'city', 'region', 'postalCode']);
    assert.deepEqual(addressFormat('AE').required, ['line1', 'region']);
    assert.deepEqual(addressFormat('NZ').required, ['line1', 'city', 'dependentLocality', 'postalCode']);
  });

  it("gives a country without data Google's defaults", () => {
    const format = addressFormat('AQ');
    assert.deepEqual(format.rows, [['line1'], ['line2'], ['city']]);
    assert.deepEqual(format.required, ['line1', 'city']);
    assert.equal(format.postalCode, undefined);
  });

  it('builds a format for every country on the list', () => {
    for (const code of Object.keys(addressData.countries)) {
      const format = addressFormat(code);
      assert.ok(format.required.includes('line1'), code);
      if (format.postalCode) assert.match(format.postalCode.example, format.postalCode.pattern, code);
    }
  });
});

describe('checkAddress', () => {
  it('accepts an Indian address and tidies it', () => {
    const check = checkAddress({
      countryCode: 'in',
      line1: ' Plot 12, Road 3 ',
      line2: '',
      city: 'Hyderabad',
      region: 'telangana',
      postalCode: '500081',
    });
    assert.deepEqual(check, {
      valid: true,
      address: {
        countryCode: 'IN',
        line1: 'Plot 12, Road 3',
        city: 'Hyderabad',
        region: 'Telangana',
        postalCode: '500081',
      },
    });
  });

  it('stores a region picked by its name or ISO code as listed', () => {
    const check = checkAddress({
      countryCode: 'US',
      line1: '1 Main St',
      city: 'Cupertino',
      region: 'california',
      postalCode: '95014',
    });
    assert.equal(check.valid && check.address.region, 'CA');
  });

  it('names each missing required part', () => {
    assert.deepEqual(issuesOf(checkAddress({ countryCode: 'IN' })), [
      'line1: Address line 1 is required',
      'city: City is required',
      'region: State is required',
      'postalCode: PIN code is required',
    ]);
    assert.deepEqual(issuesOf(checkAddress({ line1: 'x' })), ['countryCode: Country is required']);
  });

  it('checks the postal code format with an example', () => {
    const check = checkAddress({ countryCode: 'IN', line1: 'x', city: 'y', region: 'Telangana', postalCode: '5000' });
    assert.deepEqual(issuesOf(check), ['postalCode: Enter a PIN code like 110034']);
  });

  it('checks the postal code belongs to the region', () => {
    const check = checkAddress({ countryCode: 'IN', line1: 'x', city: 'y', region: 'Telangana', postalCode: '110034' });
    assert.deepEqual(issuesOf(check), ['postalCode: This PIN code is not in Telangana']);
  });

  it('refuses a region not on the list', () => {
    const check = checkAddress({ countryCode: 'AE', line1: 'x', region: 'Atlantis' });
    assert.deepEqual(issuesOf(check), ['region: Select an emirate from the list']);
  });

  it('upper-cases the postal code and drops the parts the country does not use', () => {
    const check = checkAddress({
      countryCode: 'GB',
      line1: '1 High St',
      city: 'London',
      region: 'x',
      postalCode: 'ec1y  8sy',
    });
    assert.deepEqual(check, {
      valid: true,
      address: { countryCode: 'GB', line1: '1 High St', city: 'London', postalCode: 'EC1Y 8SY' },
    });
  });

  it('drops the spaces of a postal code only when the country writes its codes without them', () => {
    const india = checkAddress({
      countryCode: 'IN',
      line1: '12 MG Road',
      city: 'Hyderabad',
      region: 'Telangana',
      postalCode: '500 001',
    });
    assert.equal(india.valid && india.address.postalCode, '500001');
    const britain = checkAddress({ countryCode: 'GB', line1: '1 High St', city: 'London', postalCode: 'EC1Y8SY' });
    assert.equal(britain.valid && britain.address.postalCode, 'EC1Y8SY');
  });

  it('caps the length of each part', () => {
    const check = checkAddress({ countryCode: 'DE', line1: 'x'.repeat(256), city: 'Berlin', postalCode: '10115' });
    assert.deepEqual(issuesOf(check), ['line1: Address line 1 must be at most 255 characters']);
  });
});

describe('isAddressEmpty', () => {
  it('ignores the country and blank parts', () => {
    assert.equal(isAddressEmpty(undefined), true);
    assert.equal(isAddressEmpty({ countryCode: 'IN', line1: '  ' }), true);
    assert.equal(isAddressEmpty({ countryCode: 'IN', city: 'Hyderabad' }), false);
  });
});
