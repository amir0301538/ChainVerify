import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export function LandingPage() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#dbeafe,transparent_45%),radial-gradient(circle_at_80%_0%,#ccfbf1,transparent_40%)]" />
      <div className="relative mx-auto flex min-h-[70vh] max-w-6xl flex-col justify-center gap-8 px-4 py-16">
        <div className="flex items-center gap-3 text-[var(--cv-teal)]">
          <ShieldCheck size={36} />
          <span className="text-sm font-semibold uppercase tracking-[0.2em]">
            ChainVerify
          </span>
        </div>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-[var(--cv-navy)] sm:text-5xl">
          Blockchain-based product authenticity and supply chain verification
        </h1>
        <p className="max-w-2xl text-lg text-slate-600">
          Register products on-chain, transfer custody with cryptographic proof,
          and let anyone verify authenticity with a public product ID or QR code.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/verify" className="cv-btn cv-btn-primary">
            Verify a product
          </Link>
          <Link to="/register" className="cv-btn cv-btn-ghost">
            Create participant account
          </Link>
        </div>
      </div>
    </section>
  );
}
