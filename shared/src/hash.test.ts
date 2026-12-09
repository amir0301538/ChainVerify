import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashMetadata, serializeMetadata, sha256Hex } from "./hash";

describe("serializeMetadata", () => {
  it("sorts keys deterministically", () => {
    const a = serializeMetadata({ b: 1, a: 2, nested: { z: 1, a: 0 } });
    const b = serializeMetadata({ nested: { a: 0, z: 1 }, a: 2, b: 1 });
    assert.equal(a, b);
    assert.equal(a, '{"a":2,"b":1,"nested":{"a":0,"z":1}}');
  });

  it("preserves array order", () => {
    assert.equal(serializeMetadata({ items: [3, 1, 2] }), '{"items":[3,1,2]}');
  });
});

describe("sha256Hex", () => {
  it("matches known digests", () => {
    assert.equal(
      sha256Hex(""),
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    assert.equal(
      sha256Hex("abc"),
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("hashMetadata", () => {
  it("is stable across key order", () => {
    const h1 = hashMetadata({ sku: "A1", qty: 10, meta: { color: "red", size: "M" } });
    const h2 = hashMetadata({ qty: 10, meta: { size: "M", color: "red" }, sku: "A1" });
    assert.equal(h1, h2);
    assert.match(h1, /^[a-f0-9]{64}$/);
  });

  it("changes when data changes", () => {
    const h1 = hashMetadata({ sku: "A1" });
    const h2 = hashMetadata({ sku: "A2" });
    assert.notEqual(h1, h2);
  });
});
