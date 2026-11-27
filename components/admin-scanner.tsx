"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, FlipHorizontal, SwitchCamera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameras, setCameras] = useState<Array<{ deviceId: string; label: string }>>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  function stopScanner() {
    controlsRef.current?.stop();
    controlsRef.current = null;
    if (videoRef.current) {
      const stream = videoRef.current.srcObject as MediaStream | null;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      videoRef.current.srcObject = null;
    }
    setActive(false);
  }

  async function enumerateCameras() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((device) => device.kind === "videoinput");
      if (videoDevices.length > 0) {
        setCameras(
          videoDevices.map((device, index) => ({
            deviceId: device.deviceId,
            label: device.label || `Kamera ${index + 1}`,
          }))
        );
      }
    } catch {
      // ignore
    }
  }

  async function startScanner(targetFacing = facingMode, targetDeviceId = selectedDeviceId) {
    stopScanner();
    setError("");
    setStarting(true);
    scannedRef.current = false;
    lastInvalidCodeRef.current = "";

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Kamera membutuhkan HTTPS atau localhost dan izin browser.");
      }

      // Build video constraints
      const videoConstraints: MediaTrackConstraints = targetDeviceId
        ? { deviceId: { exact: targetDeviceId } }
        : { facingMode: { ideal: targetFacing } };

      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromConstraints(
        { video: videoConstraints },
        videoRef.current ?? undefined,
        (result, _decodeError, scannerControls) => {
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
        }
      );

      controlsRef.current = controls;
      setActive(true);
      void enumerateCameras();
    } catch (reason) {
      // Fallback: If ideal facingMode constraint fails on certain browsers, try generic video constraint
      if (targetFacing && !targetDeviceId) {
        try {
          const reader = new BrowserQRCodeReader();
          const controls = await reader.decodeFromConstraints(
            { video: true },
            videoRef.current ?? undefined,
            (result, _decodeError, scannerControls) => {
              if (!result || scannedRef.current) return;
              const target = getScannableTarget(result.getText());
              if (!target) return;
              scannedRef.current = true;
              scannerControls.stop();
              controlsRef.current = null;
              setActive(false);
              router.push(target);
            }
          );
          controlsRef.current = controls;
          setActive(true);
          return;
        } catch {
          // Fallback failed as well
        }
      }
      setError(reason instanceof Error ? reason.message : "Kamera tidak dapat dibuka.");
      stopScanner();
    } finally {
      setStarting(false);
    }
  }

  function handleSwitchFacing(mode: "environment" | "user") {
    setFacingMode(mode);
    setSelectedDeviceId("");
    if (active) {
      void startScanner(mode, "");
    }
  }

  function toggleCamera() {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    handleSwitchFacing(nextMode);
  }

  useEffect(() => {
    void enumerateCameras();
    return () => {
      controlsRef.current?.stop();
    };
  }, []);

  return (
    <section className="admin-panel scanner-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Pemindai QR</h2>
          <p>Gunakan kamera untuk mencari kode booking atau pesanan pelanggan.</p>
        </div>
      </div>
      <div className="scanner-content">
        <div className="scanner-view-wrap">
          <video
            ref={videoRef}
            className={cn("scanner-video", facingMode === "user" && "scale-x-[-1]")}
            muted
            playsInline
            aria-label="Pratinjau kamera pemindai QR"
          />
          <div className="scanner-frame" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          {active && <span className="scanner-live-chip"><i />Memindai</span>}

          {/* Quick Floating Switch Camera Button directly on preview */}
          {active && (
            <button
              type="button"
              className="absolute top-3 right-3 z-10 px-3 py-1.5 rounded-full bg-black/70 hover:bg-black/90 text-white backdrop-blur transition-all flex items-center gap-1.5 text-xs shadow-md border border-white/20 active:scale-95"
              onClick={toggleCamera}
              title="Ganti kamera depan atau belakang"
              aria-label="Ganti kamera depan atau belakang"
            >
              <SwitchCamera size={14} />
              <span className="font-medium">
                {facingMode === "environment" ? "Kamera Belakang" : "Kamera Depan"}
              </span>
            </button>
          )}
        </div>

        <div className="scanner-instructions">
          <h2>{active ? "Arahkan QR ke bingkai" : "Siap memindai QR"}</h2>
          <p>
            Izinkan akses kamera, lalu letakkan QR booking atau pesanan di dalam bingkai.
            Pemindaian yang valid akan membuka detail internal secara otomatis.
          </p>

          {/* Camera Selection Controls for Mobile & Desktop */}
          <div className="flex flex-col gap-2 p-3 rounded-lg border border-border/80 bg-muted/20">
            <div className="flex items-center justify-between text-xs font-semibold text-foreground">
              <span className="flex items-center gap-1.5">
                <Camera size={14} />
                Pilihan Kamera (Mobile / Desktop)
              </span>
              <span className="text-muted-foreground font-normal text-[11px]">
                {facingMode === "environment" ? "Belakang (Utama)" : "Depan (Selfie)"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium border transition-all cursor-pointer",
                  facingMode === "environment"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm font-semibold"
                    : "bg-background text-muted-foreground border-border hover:bg-accent hover:text-foreground"
                )}
                onClick={() => handleSwitchFacing("environment")}
              >
                <SwitchCamera size={14} />
                Kamera Belakang
              </button>
              <button
                type="button"
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium border transition-all cursor-pointer",
                  facingMode === "user"
                    ? "bg-primary text-primary-foreground border-primary shadow-sm font-semibold"
                    : "bg-background text-muted-foreground border-border hover:bg-accent hover:text-foreground"
                )}
                onClick={() => handleSwitchFacing("user")}
              >
                <FlipHorizontal size={14} />
                Kamera Depan
              </button>
            </div>

            {cameras.length > 1 && (
              <div className="mt-1 pt-2 border-t border-border/60">
                <label className="text-[11px] text-muted-foreground mb-1 block">
                  Perangkat kamera terdeteksi:
                </label>
                <select
                  className="w-full text-xs py-1.5 px-2 rounded border border-border bg-background text-foreground"
                  value={selectedDeviceId}
                  onChange={(e) => {
                    const deviceId = e.target.value;
                    setSelectedDeviceId(deviceId);
                    if (active) void startScanner(facingMode, deviceId);
                  }}
                >
                  <option value="">
                    Otomatis ({facingMode === "environment" ? "Belakang / Luar" : "Depan / User"})
                  </option>
                  {cameras.map((cam) => (
                    <option key={cam.deviceId} value={cam.deviceId}>
                      {cam.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {error && (
            <div className="scanner-result" role="alert">
              <strong>{error.includes("QR") ? "Kode QR tidak valid" : "Kamera tidak tersedia"}</strong>
              <br />
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {active ? (
              <Button variant="outline" className="button button-outline" onClick={stopScanner}>
                <CameraOff size={16} />
                Matikan kamera
              </Button>
            ) : (
              <Button
                className="button button-blue"
                onClick={() => void startScanner()}
                disabled={starting}
              >
                <Camera size={16} />
                {starting ? "Membuka kamera..." : "Buka kamera"}
              </Button>
            )}

            {active && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={toggleCamera}
                title="Ganti ke kamera lainnya"
              >
                <SwitchCamera size={14} />
                Ganti Kamera ({facingMode === "environment" ? "Belakang" : "Depan"})
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
