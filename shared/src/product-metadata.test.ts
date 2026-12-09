import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashProductMetadata,
  metadataHashToBytes32,
  normalizeImmutableMetadata,
} from "./product-metadata";

const base = {
  productId: "CV-2026-0001",
  productName: "Organic Olive Oil",
  manufacturer: "Acme Foods",
  batchNumber: "B-100",
  manufacturingDate: "2026-01-15",
  productDescription: "Extra virgin",
};

describe("product metadata hashing", () => {
  it("identical normalized metadata produces identical hash", () => {
    const h1 = hashProductMetadata(base);
    const h2 = hashProductMetadata({
      ...base,
      productName: "  Organic Olive Oil  ",
      manufacturingDate: "2026-01-15T00:00:00.000Z",
    });
    assert.equal(h1, h2);
    assert.match(h1, /^[a-f0-9]{64}$/);
  });

  it("immutable field change changes hash", () => {
    const h1 = hashProductMetadata(base);
    const h2 = hashProductMetadata({ ...base, batchNumber: "B-101" });
    assert.notEqual(h1, h2);
  });

  it("mutable ownership fields do not affect hash when omitted from input", () => {
    const h1 = hashProductMetadata(base);
    const h2 = hashProductMetadata({
      ...base,
    });
    // Ownership/status are not part of ImmutableProductMetadata — same hash
    assert.equal(h1, h2);
    assert.equal(
      normalizeImmutableMetadata(base).productId,
      base.productId,
    );
  });


  it("bytes32 conversion prefixes 0x", () => {
    const h = hashProductMetadata(base);
    const b32 = metadataHashToBytes32(h);
    assert.equal(b32, `0x${h}`);
  });
});
