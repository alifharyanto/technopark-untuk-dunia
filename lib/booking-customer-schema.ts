import { z } from "zod";

export const bookingCustomerDetailsSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(25).default(""),
  email: z.string().trim().max(160).refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)),
  address: z.string().trim().min(1).max(400),
}).strict();
