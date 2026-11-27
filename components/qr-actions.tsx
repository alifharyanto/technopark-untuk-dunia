"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyButton({
  value,
  label = "Salin kode",
  size,
  className,
}: {
  value: string;
  label?: string;
  size?: "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("error");
    }
    window.setTimeout(() => setState("idle"), 2200);
  }

  return (
    <span className="copy-button-wrap inline-flex items-center">
      <Button
        type="button"
        variant="outline"
        size={size}
        className={className}
        onClick={() => void copy()}
        aria-label={label}
      >
        {state === "copied" ? <Check size={size === "xs" ? 12 : 16} /> : <Copy size={size === "xs" ? 12 : 16} />}
        {state === "copied" ? "Tersalin" : label}
      </Button>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Kode berhasil disalin." : state === "error" ? "Kode gagal disalin. Silakan pilih dan salin kodenya secara manual." : ""}
      </span>
    </span>
  );
}

export function DownloadQrButton({ code }: { code: string }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  async function downloadQr() {
    setDownloading(true);
    setError("");
    try {
      const svg = document.getElementById(`qr-svg-${code}`);
      if (!(svg instanceof SVGSVGElement)) throw new Error("QR tidak ditemukan. Muat ulang halaman lalu coba lagi.");
      const source = new XMLSerializer().serializeToString(svg);
      const image = new Image();
      const imageUrl = URL.createObjectURL(new Blob([source], { type: "image/svg+xml;charset=utf-8" }));
      try {
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("QR gagal diproses menjadi gambar."));
          image.src = imageUrl;
        });
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1024;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Browser tidak mendukung pembuatan gambar QR.");
        context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--site-surface").trim();
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((result) => result ? resolve(result) : reject(new Error("File QR gagal dibuat.")), "image/png");
        });
        const file = new File([blob], `qr-${code}.png`, { type: "image/png" });
        const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
          || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        if (isAppleMobile && navigator.share && navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: `QR booking ${code}` });
            return;
          } catch (reason) {
            if (reason instanceof DOMException && reason.name === "AbortError") return;
          }
        }
        const link = document.createElement("a");
        const downloadUrl = URL.createObjectURL(blob);
        link.href = downloadUrl;
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      } finally {
        URL.revokeObjectURL(imageUrl);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "QR gagal diunduh.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="qr-download-action">
      <Button type="button" variant="outline" onClick={() => void downloadQr()} disabled={downloading}>
        <Download size={16} />{downloading ? "Menyiapkan QR..." : "Unduh QR"}
      </Button>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
