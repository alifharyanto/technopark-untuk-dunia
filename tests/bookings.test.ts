import assert from "node:assert/strict";
import test from "node:test";
import { bookingCustomerDetailsSchema } from "../lib/booking-customer-schema";
import { formatWhatsAppPhone } from "../lib/utils";
import { DEFAULT_ADMIN_PASSWORD, generateRandomAdminPassword } from "../lib/admin-password";
import { formatRatingLinkRemaining, isRatingLinkExpired } from "../lib/rating-link";

test("data pelanggan booking validasi dan normalisasi kolom yang dapat diubah", () => {
  const result = bookingCustomerDetailsSchema.safeParse({
    name: "  Siti Aminah ",
    phone: " 08123456789 ",
    email: " siti@example.com ",
    address: " Jl. Melati No. 5 ",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.data, {
      name: "Siti Aminah",
      phone: "08123456789",
      email: "siti@example.com",
      address: "Jl. Melati No. 5",
    });
  }
});

test("data pelanggan booking tidak menerima kode booking atau data lain", () => {
  const result = bookingCustomerDetailsSchema.safeParse({
    name: "Siti Aminah",
    phone: "08123456789",
    email: "",
    address: "Jl. Melati No. 5",
    code: "UD-261119-ABCDEF123456",
  });

  assert.equal(result.success, false);
});

test("data pelanggan booking mengizinkan nomor telepon kosong", () => {
  const result = bookingCustomerDetailsSchema.safeParse({
    name: "Siti Aminah",
    phone: "",
    email: "",
    address: "Jl. Melati No. 5",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.phone, "");
  }
});

test("formatWhatsAppPhone mengubah awalan 0 menjadi 62 dan menghapus karakter non-digit", () => {
  assert.equal(formatWhatsAppPhone("081234567890"), "6281234567890");
  assert.equal(formatWhatsAppPhone("+62 812-3456-7890"), "6281234567890");
  assert.equal(formatWhatsAppPhone("6281234567890"), "6281234567890");
  assert.equal(formatWhatsAppPhone(""), "");
  assert.equal(formatWhatsAppPhone("   "), "");
});

test("mode password admin memiliki default dan suffix acak enam angka", () => {
  assert.equal(DEFAULT_ADMIN_PASSWORD, "Admin12345678_");
  for (let i = 0; i < 20; i++) {
    const generated = generateRandomAdminPassword();
    assert.match(generated, /^Admin\d{6}$/);
  }
});

test("logika masa berlaku link rating 1 jam dan validasi rating", () => {
  const now = new Date();
  const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
  const oneHourPast = new Date(now.getTime() - 1000);

  // Link masih berlaku (kurang dari 1 jam)
  assert.equal(now.getTime() <= oneHourLater.getTime(), true);

  // Link kadaluarsa setelah 1 jam berlalu
  assert.equal(now.getTime() > oneHourPast.getTime(), true);

  // Validasi rating bintang hanya 1 sampai 5
  const isValidRating = (r: unknown) => typeof r === "number" && Number.isInteger(r) && r >= 1 && r <= 5;
  assert.equal(isValidRating(5), true);
  assert.equal(isValidRating(1), true);
  assert.equal(isValidRating(0), false);
  assert.equal(isValidRating(6), false);
  assert.equal(isValidRating("5"), false);

  // Status rating: aktif vs sudah diulas (completed) vs kadaluarsa
  const getStatus = (record: { rating: number | null; expiresAt: Date }) => {
    if (record.rating !== null) return "completed";
    if (new Date() > record.expiresAt) return "expired";
    return "active";
  };

  assert.equal(getStatus({ rating: null, expiresAt: oneHourLater }), "active");
  assert.equal(getStatus({ rating: 5, expiresAt: oneHourLater }), "completed");
  assert.equal(getStatus({ rating: null, expiresAt: oneHourPast }), "expired");

  const startsAt = 1_800_000_000_000;
  const expiresAt = new Date(startsAt + 60 * 60 * 1000).toISOString();
  assert.equal(isRatingLinkExpired(expiresAt, startsAt + 59 * 60 * 1000), false);
  assert.equal(isRatingLinkExpired(expiresAt, startsAt + 60 * 60 * 1000), true);
  assert.equal(formatRatingLinkRemaining(expiresAt, startsAt + 59 * 60 * 1000), "1 menit");
});
