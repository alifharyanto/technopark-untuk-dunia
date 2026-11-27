"use client";

import { BadgeCheck, BriefcaseBusiness, Handshake, School, Wallet, Wrench } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const benefits = {
  siswa: [
    { icon: BriefcaseBusiness, title: "Pengalaman kerja riil", text: "Siswa belajar menangani kebutuhan pelanggan dengan pendampingan guru." },
    { icon: Wallet, title: "Insentif jasa", text: "Proyek produksi memberi ruang belajar kewirausahaan dan pengelolaan hasil kerja." },
    { icon: BadgeCheck, title: "Portofolio terverifikasi", text: "Hasil kerja terdokumentasi sebagai bekal kompetensi siswa." },
  ],
  sekolah: [
    { icon: Wrench, title: "Fasilitas praktik", text: "Kegiatan produksi menghubungkan materi pembelajaran dengan pekerjaan nyata." },
    { icon: Handshake, title: "Kemitraan industri", text: "Kolaborasi membuka kesempatan penyelarasan kurikulum dan praktik kerja." },
    { icon: School, title: "Pembelajaran terapan", text: "Teaching Factory memberi konteks kerja pada kompetensi kejuruan." },
  ],
  publik: [
    { icon: Wallet, title: "Estimasi transparan", text: "Pelanggan menerima penjelasan dan estimasi sebelum pengerjaan disetujui." },
    { icon: BadgeCheck, title: "Didampingi instruktur", text: "Pengerjaan dilakukan siswa dengan arahan guru pembimbing." },
    { icon: Handshake, title: "Mendukung vokasi", text: "Menggunakan layanan ikut memberi pengalaman praktik bagi siswa." },
  ],
};

export function BenefitsTabs() {
  return (
    <section className="benefits-section" aria-labelledby="benefits-title">
      <div className="section-intro centered">
        <span className="site-eyebrow">Model kolaborasi</span>
        <h2 id="benefits-title">Teaching Factory memberi nilai untuk semua</h2>
        <p>Pendidikan vokasi yang menghubungkan proses belajar dengan kebutuhan layanan teknologi.</p>
      </div>
      <Tabs className="benefits-tabs" defaultValue="siswa">
        <TabsList aria-label="Manfaat Teaching Factory">
          <TabsTrigger value="siswa">Untuk Siswa</TabsTrigger>
          <TabsTrigger value="sekolah">Untuk Sekolah</TabsTrigger>
          <TabsTrigger value="publik">Untuk Publik &amp; UMKM</TabsTrigger>
        </TabsList>
        {Object.entries(benefits).map(([key, cards]) => (
          <TabsContent className="benefits-grid" key={key} value={key}>
            {cards.map(({ icon: Icon, title, text }) => (
              <article className="benefit-card" key={title}>
                <span className="benefit-icon"><Icon size={22} strokeWidth={1.75} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
