import { randomInt } from "node:crypto";

export const DEFAULT_ADMIN_PASSWORD = "Admin12345678_";

export function generateRandomAdminPassword(): string {
  return `Admin${String(randomInt(100000, 1000000))}`;
}
