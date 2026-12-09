import { createHash } from "crypto";

/**
 * Deterministic JSON serialization: sort object keys recursively,
 * stringify with no whitespace. Arrays keep order.
 */
export function serializeMetadata(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      sorted[key] = sortKeys(obj[key]);
    }
    return sorted;
  }
  return value;
}

/** SHA-256 hex digest of a UTF-8 string. */
export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

/** Hash canonical metadata JSON with SHA-256. */
export function hashMetadata(metadata: unknown): string {
  return sha256Hex(serializeMetadata(metadata));
}
