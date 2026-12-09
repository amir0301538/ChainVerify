import { describe, expect, it } from 'vitest';

function extractProductId(raw: string) {
  const value = raw.trim();
  const match = value.match(/\/verify\/([^/?#]+)/i);
  return decodeURIComponent(match?.[1] || value);
}

describe('extractProductId', () => {
  it('parses qr urls and raw ids', () => {
    expect(extractProductId('CV-1')).toBe('CV-1');
    expect(
      extractProductId('http://127.0.0.1:5173/verify/CV-99'),
    ).toBe('CV-99');
  });
});
