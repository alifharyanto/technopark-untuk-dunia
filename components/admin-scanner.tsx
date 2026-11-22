"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { Button } from "@/components/ui/button";

function getScannableTarget(value: string) {
  const rawCode = value.trim();
  if (/^UD-\d{6}-[A-F0-9]{12}$/i.test(rawCode)) return `/admin/page/booking/${rawCode.toUpperCase()}/detail`;
  if (/^UDO-\d{6}-[A-F0-9]{10}$/i.test(rawCode)) return `/admin/page/order/${rawCode.toUpperCase()}/detail`;
  try {
    const url = new URL(rawCode);
    if (url.origin !== window.location.origin) return null;
    if (/^\/admin\/page\/booking\/[^/]+\/detail\/?$/.test(url.pathname)) return url.pathname;
    if (/^\/admin\/page\/order\/[^/]+\/detail\/?$/.test(url.pathname)) return url.pathname;
    return null;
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
        const target = getScannableTarget(result.getText());
        if (!target) {
          if (lastInvalidCodeRef.current !== result.getText()) {
            lastInvalidCodeRef.current = result.getText();
            setError("QR tidak berisi kode booking atau pesanan Untuk Dunia yang valid.");
          }
          return;
        }
        scannedRef.current = true;
        scannerControls.stop();
        controlsRef.current = null;
        setActive(false);
        router.push(target);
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
      <div className="admin-panel-head"><div><h2>Pemindai QR</h2><p>Gunakan kamera untuk mencari kode booking atau pesanan pelanggan.</p></div></div>
      <div className="scanner-content">
        <div className="scanner-view-wrap">
          <video ref={videoRef} className="scanner-video" muted playsInline aria-label="Pratinjau kamera pemindai QR" />
          <div className="scanner-frame" aria-hidden="true"><span /><span /><span /><span /></div>
          {active && <span className="scanner-live-chip"><i />Memindai</span>}
        </div>
        <div className="scanner-instructions">
          <h2>{active ? "Arahkan QR ke bingkai" : "Siap memindai QR"}</h2>
          <p>Izinkan akses kamera, lalu letakkan QR booking atau pesanan di dalam bingkai. Pemindaian yang valid akan membuka detail internal.</p>
          {error && <div className="scanner-result" role="alert"><strong>{error.includes("QR") ? "Kode QR tidak valid" : "Kamera tidak tersedia"}</strong><br />{error}</div>}
          {active
            ? <Button variant="outline" className="button button-outline" onClick={stopScanner}><CameraOff size={16} />Matikan kamera</Button>
            : <Button className="button button-blue" onClick={() => void startScanner()} disabled={starting}><Camera size={16} />{starting ? "Membuka kamera..." : "Buka kamera"}</Button>}
        </div>
      </div>
    </section>
  );
}
