import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button, ErrorState } from './ui';

export function QRScanner({
  onDetected,
}: {
  onDetected: (value: string) => void;
}) {
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const regionId = 'cv-qr-reader';

  useEffect(() => {
    return () => {
      void stop();
    };
  }, []);

  async function start() {
    setError(null);
    try {
      const scanner = new Html5Qrcode(regionId);
      scannerRef.current = scanner;
      setActive(true);
      const boxSize = Math.min(220, Math.max(160, Math.floor(window.innerWidth * 0.62)));
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: boxSize },
        (decoded) => {
          onDetected(decoded);
          void stop();
        },
        () => undefined,
      );
    } catch (err) {
      setActive(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Camera unavailable. Allow camera access or enter the product ID manually.',
      );
    }
  }

  async function stop() {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setActive(false);
    if (scanner?.isScanning) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        /* ignore */
      }
    }
  }

  return (
    <div className="cv-card p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap gap-2">
        {!active ? (
          <Button type="button" className="w-full sm:w-auto" onClick={() => void start()}>
            Scan QR with camera
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="w-full sm:w-auto"
            onClick={() => void stop()}
          >
            Stop scanner
          </Button>
        )}
      </div>
      <div id={regionId} className="mx-auto max-w-md overflow-hidden rounded-lg" />
      {error ? (
        <div className="mt-3">
          <ErrorState message={error} />
        </div>
      ) : null}
    </div>
  );
}
