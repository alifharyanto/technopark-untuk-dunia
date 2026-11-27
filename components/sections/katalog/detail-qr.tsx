"use client";

import { useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";

const subscribeToNothing = () => () => {};
const getBrowserOrigin = () => window.location.origin;
const getServerOrigin = () => "";

export function CatalogDetailQr({ href }: { href: string }) {
  const origin = useSyncExternalStore(subscribeToNothing, getBrowserOrigin, getServerOrigin);
  const value = origin ? new URL(href, origin).toString() : href;

  return (
    <div className="catalog-detail-qr">
      <div><QRCodeSVG value={value} size={88} level="M" includeMargin /></div>
      <span><strong>QR pemesanan cepat</strong><small>Pindai untuk membuka formulir pada ponsel.</small></span>
    </div>
  );
}
