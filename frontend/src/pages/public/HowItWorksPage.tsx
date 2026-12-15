const steps = [
  'Participants register and link a MetaMask wallet via signed challenge.',
  'Admin approves the account and authorizes the wallet on the smart contract.',
  'Manufacturers register immutable product metadata; backend hashes with SHA-256.',
  'Manufacturer submits registerProduct via MetaMask; backend verifies the receipt.',
  'Owners transfer products; recipients confirm receiveProduct on-chain.',
  'Anyone can verify authenticity publicly with product ID or QR code.',
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1
        className="font-semibold text-[var(--cv-navy)]"
        style={{ fontSize: 'var(--cv-text-title)' }}
      >
        How it works
      </h1>
      <ol className="mt-6 space-y-3 sm:space-y-4">
        {steps.map((step, i) => (
          <li key={step} className="cv-card flex gap-3 p-3 sm:gap-4 sm:p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--cv-blue)] text-sm font-bold text-white">
              {i + 1}
            </span>
            <p className="min-w-0 text-sm text-slate-700 sm:text-base">{step}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
