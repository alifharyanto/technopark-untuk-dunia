"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

const subscribeToNothing = () => () => {};
const getBrowserOrigin = () => window.location.origin;
const getServerOrigin = () => "";

const steps = [
  {
    title: "Scan QR Code Technopark",
    description: "Buka formulir booking melalui tautan atau kode QR yang tersedia di loket.",
  },
  {
    title: "Pilih metode layanan",
    description: "Antarkan perangkat ke workshop atau ajukan kunjungan teknisi ke lokasi.",
  },
  {
    title: "Ceritakan kendala perangkat",
    description: "Isi detail perangkat dan lampirkan foto atau video agar tim memahami kebutuhan Anda.",
  },
  {
    title: "Simpan kode booking",
    description: "Tim akan mengonfirmasi jadwal. Gunakan kode booking untuk melihat tanda terima digital.",
  },
];

export function BookingSteps() {
  const origin = useSyncExternalStore(subscribeToNothing, getBrowserOrigin, getServerOrigin);
  const bookingUrl = origin ? new URL("/booking", origin).toString() : "/booking";

  return (
    <section className="booking-steps-section" id="cara-pesan" aria-labelledby="booking-steps-title">
      <div className="section-intro centered">
        <span className="site-eyebrow">Alur layanan cepat</span>
        <h2 id="booking-steps-title">Pesan dan lacak servis via tiket QR</h2>
        <p>Mulai booking dari ponsel, simpan kode referensi, lalu tunggu konfirmasi dari tim Untuk Dunia.</p>
      </div>
      <div className="booking-steps-layout">
        <div className="booking-ticket-preview">
          <div className="ticket-preview-head">
            <span className="ticket-preview-mark">UD</span>
            <span><strong>Untuk Dunia</strong><small>Formulir layanan</small></span>
            <i aria-hidden="true" />
          </div>
          <div className="ticket-preview-code">
            <span>Booking service</span>
            <strong>Mulai permintaan</strong>
            <div className="ticket-preview-qr" aria-label="QR untuk membuka formulir booking">
              <QRCodeSVG value={bookingUrl} size={160} level="M" includeMargin />
            </div>
            <small>Pindai untuk membuka formulir booking</small>
          </div>
          <Link className="ticket-preview-link" href="/booking">Buka formulir booking</Link>
        </div>
        <ol className="booking-step-list">
          {steps.map((step, index) => (
            <li className="booking-step" key={step.title}>
              <span className="booking-step-number">{index + 1}</span>
              <div><h3>{step.title}</h3><p>{step.description}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
