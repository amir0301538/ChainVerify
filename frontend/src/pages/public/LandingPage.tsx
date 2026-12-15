import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export function LandingPage() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#dbeafe,transparent_45%),radial-gradient(circle_at_80%_0%,#ccfbf1,transparent_40%)]" />
      <div className="relative mx-auto flex min-h-[min(70vh,44rem)] max-w-6xl flex-col justify-center gap-5 px-4 py-10 sm:gap-8 sm:py-16">
        <div className="flex items-center gap-2 text-[var(--cv-teal)] sm:gap-3">
          <ShieldCheck className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" aria-hidden />
          <span className="text-xs font-semibold uppercase tracking-[0.18em] sm:text-sm sm:tracking-[0.2em]">
            ChainVerify
          </span>
        </div>
        <h1 className="max-w-3xl text-[1.75rem] font-semibold leading-tight text-[var(--cv-navy)] sm:text-4xl md:text-5xl">
          Blockchain-based product authenticity and supply chain verification
        </h1>
        <p className="max-w-2xl text-base text-slate-600 sm:text-lg">
          Register products on-chain, transfer custody with cryptographic proof,
          and let anyone verify authenticity with a public product ID or QR code.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link to="/verify" className="cv-btn cv-btn-primary w-full sm:w-auto">
            Verify a product
          </Link>
          <Link to="/register" className="cv-btn cv-btn-ghost w-full sm:w-auto">
            Create participant account
          </Link>
        </div>
      </div>
    </section>
  );
}
