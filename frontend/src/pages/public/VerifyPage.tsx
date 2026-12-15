import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productsApi } from '../../api/endpoints';
import { apiErrorMessage } from '../../api/client';
import { QRScanner } from '../../components/QRScanner';
import { ProductTimeline } from '../../components/ProductTimeline';
import {
  Button,
  ErrorState,
  FormField,
  LoadingSpinner,
  StatusBadge,
} from '../../components/ui';
import type { VerificationResult } from '../../types';

function extractProductId(raw: string) {
  const value = raw.trim();
  const match = value.match(/\/verify\/([^/?#]+)/i);
  return decodeURIComponent(match?.[1] || value);
}

export function VerifyPage() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(routeId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof productsApi.verify>
  > | null>(null);

  async function runVerify(id: string) {
    const publicId = extractProductId(id);
    if (!publicId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await productsApi.verify(publicId);
      setResult(data);
      if (routeId !== publicId) navigate(`/verify/${encodeURIComponent(publicId)}`, { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (routeId) void runVerify(routeId);
  }, [routeId]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void runVerify(input);
  }

  const authentic = result?.result === ('AUTHENTIC' as VerificationResult);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1
        className="font-semibold text-[var(--cv-navy)]"
        style={{ fontSize: 'var(--cv-text-title)' }}
      >
        Public product verification
      </h1>
      <p className="mt-2 text-sm text-slate-600 sm:text-base">
        No account required. Enter a public product ID or scan a QR code.
      </p>

      <form className="cv-card mt-6 space-y-3 p-4 sm:p-5" onSubmit={onSubmit}>
        <FormField label="Public product ID">
          <input
            className="cv-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="CV-…"
          />
        </FormField>
        <Button type="submit" className="w-full sm:w-auto">
          Verify
        </Button>
      </form>

      <div className="mt-4">
        <QRScanner
          onDetected={(value) => {
            const id = extractProductId(value);
            setInput(id);
            void runVerify(id);
          }}
        />
      </div>

      {loading ? (
        <div className="mt-6">
          <LoadingSpinner label="Checking product and blockchain…" />
        </div>
      ) : null}
      {error ? (
        <div className="mt-6">
          <ErrorState message={error} />
        </div>
      ) : null}

      {result ? (
        <div
          className={`cv-card mt-6 p-4 sm:p-6 ${
            authentic ? 'border-emerald-300 bg-emerald-50' : 'border-amber-200 bg-amber-50'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="break-all text-lg font-semibold sm:text-xl">
              {result.publicProductId}
            </h2>
            <StatusBadge status={result.result} />
          </div>
          {authentic ? (
            <div className="mt-4 space-y-2 text-sm text-slate-700">
              <p>
                <strong>Name:</strong> {result.metadata?.productName}
              </p>
              <p>
                <strong>Manufacturer:</strong> {result.metadata?.manufacturer}
              </p>
              <p>
                <strong>Batch:</strong> {result.metadata?.batchNumber}
              </p>
              <p>
                <strong>Metadata hash:</strong>{' '}
                <code className="break-all">{result.metadataHash}</code>
              </p>
              <p>
                <strong>Current owner wallet:</strong>{' '}
                <code className="break-all">{result.currentOwnerWallet}</code>
              </p>
              <div className="mt-6">
                <h3 className="mb-3 font-semibold">History</h3>
                <ProductTimeline events={result.history || []} />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-700">
              This product is not marked authentic. Backend result:{' '}
              <strong>{result.result}</strong>
              {result.storedMetadataHash && result.onChainMetadataHash ? (
                <>
                  <br />
                  Stored hash: <code>{result.storedMetadataHash}</code>
                  <br />
                  On-chain hash: <code>{result.onChainMetadataHash}</code>
                </>
              ) : null}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
