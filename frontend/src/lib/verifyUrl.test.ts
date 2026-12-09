import { describe, expect, it } from 'vitest';
import { verifyUrl } from '../config';

describe('verifyUrl', () => {
  it('builds public verification path from product id', () => {
    const url = verifyUrl('CV-123');
    expect(url).toContain('/verify/CV-123');
  });
});
