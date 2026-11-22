import assert from "node:assert/strict";
import test from "node:test";
import { bookingCustomerDetailsSchema } from "../lib/booking-customer-schema";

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
