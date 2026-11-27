"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play, QrCode } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";

type VideoHeroProps = {
  source?: string;
  poster?: string;
};

export function VideoHero({
  source = "/assets/video/intro.mp4",
  poster = "/assets/internal/root/device-placeholder.svg",
}: VideoHeroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPlayback = () => {
      if (motionPreference.matches) {
        video.pause();
        setPlaying(false);
        return;
      }
      void video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    };
    syncPlayback();
    motionPreference.addEventListener("change", syncPlayback);
    return () => motionPreference.removeEventListener("change", syncPlayback);
  }, []);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  return (
    <section className="video-hero" aria-labelledby="home-title">
      <video
        ref={videoRef}
        className="video-hero-media"
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={source} type="video/mp4" />
      </video>
      <div className="video-hero-scrim" aria-hidden="true" />
      <div className="video-hero-content">
        <div className="video-hero-topline">
        </div>
        <div className="video-hero-copy">
          <h1 id="home-title">Dikelola siswa, dibimbing guru, standar industri.</h1>
          <p>Unit produksi dan layanan teknologi informasi terpadu SMKS Wira Buana 2 Bogor. Menghadirkan solusi perangkat keras, jaringan serat optik, dan rekayasa perangkat lunak untuk publik serta UMKM.</p>
          <div className="video-hero-actions">
            <ButtonLink href="/katalog">Lihat Katalog Produk <ArrowRight size={17} /></ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
