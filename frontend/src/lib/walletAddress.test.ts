import { describe, expect, it } from 'vitest';
import { addressesMatch, getAddressSafe } from './wallet';

describe('addressesMatch', () => {
  it('matches checksummed and lowercase forms', () => {
    expect(
      addressesMatch(
        '0x5B6fAaBbCcDdEeFf001122334455667788996d0D',
        '0x5b6faabbccddeeff001122334455667788996d0d',
      ),
    ).toBe(true);
  });

  it('rejects different addresses', () => {
    expect(
      addressesMatch(
        '0x5B6fAaBbCcDdEeFf001122334455667788996d0D',
        '0x0000000000000000000000000000000000000001',
      ),
    ).toBe(false);
  });

  it('rejects null/empty', () => {
    expect(addressesMatch(null, '0x1')).toBe(false);
    expect(addressesMatch('0x1', null)).toBe(false);
    expect(addressesMatch('', '')).toBe(false);
  });
});

describe('getAddressSafe', () => {
  it('returns checksum for valid addresses', () => {
    const raw = '0x5b6faabbccddeeff001122334455667788996d0d';
    const out = getAddressSafe(raw);
    expect(out.toLowerCase()).toBe(raw);
    expect(out).not.toBe(raw); // EIP-55 mixed case
  });

  it('returns raw string when invalid', () => {
    expect(getAddressSafe('not-an-address')).toBe('not-an-address');
  });
});
