export const RATING_LINK_DURATION_MS = 60 * 60 * 1000;

export function isRatingLinkExpired(expiresAt: string, nowMs = Date.now()): boolean {
  const expiresAtMs = new Date(expiresAt).getTime();
  return !Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs;
}

export function getRatingLinkRemaining(expiresAt: string, nowMs = Date.now()): number {
  const expiresAtMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiresAtMs)) return 0;
  return Math.max(0, expiresAtMs - nowMs);
}

export function formatRatingLinkRemaining(expiresAt: string, nowMs = Date.now()): string {
  const remainingMs = getRatingLinkRemaining(expiresAt, nowMs);
  if (remainingMs <= 0) return "0 menit";

  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours} jam ${minutes} menit` : `${hours} jam`;
  }
  return `${minutes} menit`;
}
