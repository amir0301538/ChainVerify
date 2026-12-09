# Cryptography notes (Phase 1)

| Primitive | Used for | Notes |
|-----------|----------|-------|
| **SHA-256** | Deterministic metadata content hashing (`shared`) | Collision-resistant digest of canonical JSON; off-chain evidence fingerprint |
| **Keccak-256** | Ethereum hashing (tx ids, Solidity `keccak256`) | Different from SHA-256; used by EVM, not by our metadata util |
| **bcrypt** | Password hashing (planned Phase 2+ with Nest auth) | Slow KDF for credentials — not for document integrity |
| **ECDSA** | Blockchain signatures (EOA / MetaMask) | Proves account authorization of transactions; not a content hash |

Phase 1 implements SHA-256 + deterministic key-sorted JSON serialization in `@chainverify/shared`.
