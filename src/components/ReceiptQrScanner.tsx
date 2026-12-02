import React, { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import type { IScannerControls } from '@zxing/browser';
import { AlertCircle, Camera, LoaderCircle, QrCode, X } from 'lucide-react';
import { usePreferences } from '../PreferencesContext';
import { parseReceiptQr, type ReceiptQrData } from '../receiptQr';

interface ReceiptQrScannerProps {
  onReceiptFound: (receipt: ReceiptQrData) => void;
  onClose: () => void;
}

const getCameraErrorMessage = (error: unknown, t: ReturnType<typeof usePreferences>['t']) => {
  const errorName = error instanceof Error ? error.name : '';
  if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError' || errorName === 'SecurityError') {
    return t.receiptCameraPermissionDenied;
  }
  if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError' || errorName === 'OverconstrainedError') {
    return t.receiptCameraNotFound;
  }
  return t.receiptCameraUnavailable;
};

export const ReceiptQrScanner: React.FC<ReceiptQrScannerProps> = ({ onReceiptFound, onClose }) => {
  const { t } = usePreferences();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const receiptHandlerRef = useRef(onReceiptFound);
  const closeHandlerRef = useRef(onClose);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [invalidQr, setInvalidQr] = useState(false);
  const [starting, setStarting] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    receiptHandlerRef.current = onReceiptFound;
    closeHandlerRef.current = onClose;
  }, [onClose, onReceiptFound]);

  useEffect(() => {
    let disposed = false;
    let handled = false;
    let controls: IScannerControls | null = null;

    const startScanning = async () => {
      if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
        setCameraError(t.receiptCameraUnavailable);
        setStarting(false);
        return;
      }

      try {
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromVideoDevice(undefined, videoRef.current ?? undefined, (result) => {
          if (!result || handled) return;
          handled = true;
          controls?.stop();
          controlsRef.current = null;

          const receipt = parseReceiptQr(result.getText());
          if (receipt) {
            receiptHandlerRef.current(receipt);
            closeHandlerRef.current();
          } else {
            setInvalidQr(true);
          }
        });
        if (disposed) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch (error) {
        if (!disposed) setCameraError(getCameraErrorMessage(error, t));
      } finally {
        if (!disposed) setStarting(false);
      }
    };

    void startScanning();
    return () => {
      disposed = true;
      controls?.stop();
      controlsRef.current = null;
    };
  }, [attempt, t]);

  const retry = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setCameraError(null);
    setInvalidQr(false);
    setStarting(true);
    setAttempt((current) => current + 1);
  };

  const message = cameraError ?? (invalidQr ? t.receiptQrNotReceipt : null);

  return (
    <div
      className="settings-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-scanner-title"
        className="settings-dialog max-w-md"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="receipt-scanner-title" className="text-xl font-bold text-[#252a30]">{t.receiptScannerTitle}</h2>
            <p className="mt-1 text-sm text-[#707883]">{t.receiptScannerInstructions}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="header-action">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="receipt-scanner-preview mt-5">
          <video ref={videoRef} className="receipt-scanner-video" muted playsInline />
          {!cameraError && !invalidQr && starting && (
            <div className="receipt-scanner-overlay" role="status">
              <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
              <span>{t.receiptCameraStarting}</span>
            </div>
          )}
          {!cameraError && !invalidQr && !starting && (
            <div className="receipt-scanner-frame" aria-hidden="true">
              <QrCode className="h-8 w-8" />
            </div>
          )}
        </div>

        {message && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-[#b95353]/10 p-3 text-sm font-medium text-[#a64545]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          {message && (
            <button type="button" onClick={retry} className="settings-choice">
              {t.receiptScanAgain}
            </button>
          )}
          <button type="button" onClick={onClose} className="mockup-btn-primary px-4 py-2 text-sm">
            {t.close}
          </button>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-[#77808c]">
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          {t.receiptCameraSecureContext}
        </p>
      </section>
    </div>
  );
};
