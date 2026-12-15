export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1
        className="font-semibold text-[var(--cv-navy)]"
        style={{ fontSize: 'var(--cv-text-title)' }}
      >
        About ChainVerify
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
        ChainVerify is an academic/demo supply-chain platform that combines NestJS
        APIs, MongoDB Atlas, a Solidity supply-chain contract on a local Hardhat
        network, and MetaMask-signed transactions. Metadata integrity uses SHA-256;
        on-chain product IDs use Keccak-256.
      </p>
    </div>
  );
}
