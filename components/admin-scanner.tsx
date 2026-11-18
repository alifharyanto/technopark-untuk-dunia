"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";

function getBookingCode(value: string) {
  const rawCode = value.trim();
  if (/^UD-\d{6}-[A-F0-9]{12}$/i.test(rawCode)) return rawCode.toUpperCase();
  try {
    const url = new URL(rawCode);
    if (url.origin !== window.location.origin) return null;
    const match = url.pathname.match(/^\/admin\/page\/booking\/([^/]+)\/detail\/?$/);
    const code = match ? decodeURIComponent(match[1]) : "";
    return /^UD-\d{6}-[A-F0-9]{12}$/i.test(code) ? code.toUpperCase() : null;
  } catch {
    return null;
  }
}

export function AdminScanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastInvalidCodeRef = useRef("");
  const scannedRef = useRef(false);
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  function stopScanner() {
    controlsRef.current?.stop();
    controlsRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
  }

  async function startScanner() {
    setError("");
    setStarting(true);
    scannedRef.current = false;
    lastInvalidCodeRef.current = "";
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Kamera membutuhkan HTTPS atau localhost dan izin browser.");
      }
      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromConstraints({ video: { facingMode: "environment" } }, videoRef.current ?? undefined, (result, _decodeError, scannerControls) => {
        if (!result || scannedRef.current) return;
        const code = getBookingCode(result.getText());
        if (!code) {
          if (lastInvalidCodeRef.current !== result.getText()) {
            lastInvalidCodeRef.current = result.getText();
            setError("QR tidak berisi kode booking Untuk Dunia yang valid.");
          }
          return;
        }
        scannedRef.current = true;
        scannerControls.stop();
        controlsRef.current = null;
        setActive(false);
        router.push(`/admin/page/booking/${encodeURIComponent(code)}/detail`);
      });
      controlsRef.current = controls;
      setActive(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Kamera tidak dapat dibuka.");
      stopScanner();
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => () => controlsRef.current?.stop(), []);

  return (
    <section className="admin-panel scanner-panel">
      <div className="admin-panel-head"><div><span className="admin-kicker">PEMINDAI KAMERA</span><h2>Scan QR pelanggan</h2></div></div>
      <div className="scanner-content">
        <video ref={videoRef} className="scanner-video" muted playsInline aria-label="Pratinjau kamera pemindai QR" />
        <p>Izinkan akses kamera, lalu arahkan QR booking ke dalam bingkai. Detail booking hanya dapat dibuka setelah admin login.</p>
        {error && <div className="login-error" role="alert">{error}</div>}
        {active
          ? <button className="button button-outline" onClick={stopScanner}><CameraOff size={16} /> Matikan kamera</button>
          : <button className="button button-blue" onClick={() => void startScanner()} disabled={starting}><Camera size={16} />{starting ? "Membuka kamera..." : "Buka kamera"}</button>}
      </div>
    </section>
  );
}
