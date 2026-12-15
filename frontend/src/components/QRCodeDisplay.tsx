import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { verifyUrl } from '../config';
import { Button } from './ui';

export function QRCodeDisplay({ publicProductId }: { publicProductId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const url = verifyUrl(publicProductId);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, url, { width: 220, margin: 2 }).catch(
      (err: Error) => setError(err.message),
    );
  }, [url]);

  function downloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${publicProductId}-qr.png`;
    a.click();
  }

  function printQr() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = window.open('');
    if (!w) return;
    w.document.write(
      `<img src="${canvas.toDataURL('image/png')}" /><p>${publicProductId}</p><p>${url}</p>`,
    );
    w.document.close();
    w.focus();
    w.print();
  }

  return (
    <div className="cv-card p-4">
      <h3 className="font-semibold text-[var(--cv-navy)]">Product QR</h3>
      <p className="cv-mono-clip mt-1 text-xs text-slate-500">{url}</p>
      <div className="mt-3 flex justify-center overflow-hidden">
        <canvas ref={canvasRef} className="max-w-full" />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button variant="ghost" type="button" className="w-full sm:w-auto" onClick={downloadPng}>
          Download PNG
        </Button>
        <Button variant="ghost" type="button" className="w-full sm:w-auto" onClick={printQr}>
          Print
        </Button>
      </div>
    </div>
  );
}
