export function isKaryaActionAuthorized(
  token: string | undefined,
  verifySession: (value: string | undefined) => boolean,
) {
  return verifySession(token);
}

export async function runKaryaAction<T>(
  token: string | undefined,
  verifySession: (value: string | undefined) => boolean,
  action: () => Promise<T>,
) {
  if (!isKaryaActionAuthorized(token, verifySession)) {
    throw new Error("Sesi admin tidak valid atau sudah berakhir. Silakan login kembali.");
  }
  return action();
}
