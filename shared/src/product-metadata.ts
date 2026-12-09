import { createHash } from "crypto";
import { hashMetadata, serializeMetadata, sha256Hex } from "./hash";

/** Immutable product fields hashed for on-chain integrity (SHA-256). */
export interface ImmutableProductMetadata {
  productId: string;
  productName: string;
  manufacturer: string;
  batchNumber: string;
  manufacturingDate: string;
  productDescription: string;
}

export function normalizeImmutableMetadata(
  input: ImmutableProductMetadata,
): ImmutableProductMetadata {
  return {
    productId: input.productId.trim(),
    productName: input.productName.trim(),
    manufacturer: input.manufacturer.trim(),
    batchNumber: input.batchNumber.trim(),
    manufacturingDate: normalizeDate(input.manufacturingDate),
    productDescription: input.productDescription.trim(),
  };
}

function normalizeDate(value: string): string {
  const trimmed = value.trim();
  // Prefer ISO date (YYYY-MM-DD) when parseable
  const d = new Date(trimmed);
  if (!Number.isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }
  return trimmed;
}

/**
 * Canonical SHA-256 hex of immutable metadata only.
 * Mutable fields (owner, status, timestamps, history) must not be included.
 */
export function hashProductMetadata(input: ImmutableProductMetadata): string {
  return hashMetadata(normalizeImmutableMetadata(input));
}

/** 0x-prefixed bytes32 hex for Solidity (SHA-256 digest). */
export function metadataHashToBytes32(hexHash: string): string {
  const cleaned = hexHash.replace(/^0x/i, "").toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cleaned)) {
    throw new Error("metadata hash must be 32-byte hex");
  }
  return `0x${cleaned}`;
}

/**
 * Derive on-chain product id bytes32 from public product id using
 * keccak256(toUtf8Bytes(publicProductId)) — Ethereum hashing, not SHA-256.
 * Implemented with Node crypto via keccak if available; callers may also use ethers.
 * This helper returns a deterministic utf8 hex placeholder path for tests without ethers;
 * production backend should use ethers.id / keccak256(toUtf8Bytes(...)).
 */
export function publicProductIdDigestSha256(publicProductId: string): string {
  return sha256Hex(publicProductId.trim());
}

export { serializeMetadata, sha256Hex, hashMetadata };
