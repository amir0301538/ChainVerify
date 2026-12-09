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
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold text-[var(--cv-navy)]">How it works</h1>
      <ol className="mt-6 space-y-4">
        {steps.map((step, i) => (
          <li key={step} className="cv-card flex gap-4 p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--cv-blue)] text-sm font-bold text-white">
              {i + 1}
            </span>
            <p className="text-slate-700">{step}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
