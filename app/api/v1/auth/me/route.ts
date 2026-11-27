import { NextResponse } from "next/server";
import { getAdminSession, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { getAdminUserById, getAdminUserByUsername } from "@/lib/db";

export async function GET(request: Request) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }

  // Cek apakah akun masih aktif di database jika id > 0 atau ada di DB
  try {
    const userRecord = session.id > 0
      ? await getAdminUserById(session.id)
      : await getAdminUserByUsername(session.username);

    if (userRecord) {
      if (userRecord.status === "blocked") {
        return NextResponse.json(
          { error: "Akun ini telah diblokir oleh Superadmin." },
          { status: 403 },
        );
      }

      return NextResponse.json({
        user: {
          id: userRecord.id,
          username: userRecord.username,
          role: userRecord.role,
          className: userRecord.className,
          status: userRecord.status,
          permissions: userRecord.role === "superadmin"
            ? session.permissions
            : userRecord.permissions,
        },
      });
    }
  } catch (error) {
    console.error("Gagal memeriksa status terkini akun admin:", error);
  }

  return NextResponse.json({
    user: session,
  });
}
