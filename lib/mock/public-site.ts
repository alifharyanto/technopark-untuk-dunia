export type PublicMetric = {
  value: string;
  label: string;
  detail: string;
};

// TODO: ganti dengan data operasional terverifikasi dari backend.
export const homeTrustMetrics: PublicMetric[] = [
  { value: "99,4%", label: "Puas", detail: "Tingkat kepuasan purna-jual layanan." },
  { value: "BNSP", label: "Pendampingan", detail: "Pengerjaan didampingi guru pembimbing." },
  { value: "30 hari", label: "Garansi servis", detail: "Pengecekan ulang untuk kendala yang sama." },
];

// TODO: ganti dengan data operasional terverifikasi dari backend.
export const homeImpactMetrics: PublicMetric[] = [
  { value: "1.420+", label: "Produk IT & rakitan", detail: "Produk dan perangkat yang tersalurkan." },
  { value: "3.850+", label: "Unit servis", detail: "Perangkat yang ditangani di workshop." },
  { value: "320+", label: "Siswa vokasi", detail: "Siswa yang mengikuti proyek terapan." },
  { value: "48+", label: "Proyek software", detail: "Sistem web dan POS hasil pembelajaran." },
];

// TODO: verifikasi angka dan status ini dengan data institusi sebelum ditampilkan.
export const aboutMetrics: PublicMetric[] = [
  { value: "2021", label: "Tahun pendirian", detail: "Teaching Factory Untuk Dunia." },
  { value: "100%", label: "Proyek nyata", detail: "Pembelajaran berbasis proyek." },
  { value: "LSP-P1", label: "BNSP terlisensi", detail: "Skema sertifikasi profesi." },
  { value: "28+", label: "Mitra DUDI", detail: "Jejaring dunia kerja dan industri." },
];
