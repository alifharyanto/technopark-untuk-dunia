import { NextResponse } from "next/server";
import {
  forbiddenAdminResponse,
  getAdminSession,
  hashPassword,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth";
import {
  deleteAdminUser,
  getAdminUserById,
  setAdminPasswordMode,
  getAdminUserByUsername,
  updateAdminUser,
} from "@/lib/db";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteParams) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("Hanya Superadmin yang dapat memperbarui akun admin.");
  }

  const { id } = await context.params;
  const userId = parseInt(id, 10);
  if (Number.isNaN(userId) || userId <= 0) {
    return NextResponse.json({ error: "ID admin tidak valid." }, { status: 400 });
  }

  try {
    const existingUser = await getAdminUserById(userId);
    if (!existingUser) {
      return NextResponse.json({ error: "Akun admin tidak ditemukan." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const updatePayload: {
      username?: string;
      className?: string;
      status?: "active" | "blocked";
      permissions?: string[];
      passwordHash?: string;
      passwordPlain?: string;
    } = {};

    if (typeof body.username === "string") {
      const trimmedUser = body.username.trim().toLowerCase();
      if (trimmedUser && trimmedUser !== existingUser.username) {
        if (trimmedUser.length < 3 || trimmedUser.length > 50) {
          return NextResponse.json(
            { error: "Username minimal 3 karakter dan maksimal 50 karakter." },
            { status: 400 },
          );
        }
        if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUser)) {
          return NextResponse.json(
            { error: "Username hanya boleh memuat huruf, angka, titik, strip (-), dan garis bawah (_)." },
            { status: 400 },
          );
        }
        const conflict = await getAdminUserByUsername(trimmedUser);
        if (conflict && conflict.id !== userId) {
          return NextResponse.json(
            { error: `Username "${trimmedUser}" sudah digunakan oleh akun lain.` },
            { status: 409 },
          );
        }
        updatePayload.username = trimmedUser;
      }
    }

    if (typeof body.className === "string") {
      updatePayload.className = body.className.trim();
    }

    if (body.status === "active" || body.status === "blocked") {
      // Superadmin tidak boleh memblokir akunnya sendiri
      if (session.id === userId && body.status === "blocked") {
        return NextResponse.json(
          { error: "Anda tidak dapat memblokir akun Anda sendiri." },
          { status: 400 },
        );
      }
      updatePayload.status = body.status;
    }

    if (Array.isArray(body.permissions)) {
      updatePayload.permissions = body.permissions.filter((p: unknown): p is string => typeof p === "string");
    }

    if (body.passwordMode === "default" || body.passwordMode === "random") {
      const rotation = await setAdminPasswordMode(userId, body.passwordMode);
      return NextResponse.json({
        success: true,
        message: body.passwordMode === "random"
          ? `Mode password acak diaktifkan. Password baru: ${rotation.passwordPlain}`
          : `Password akun dikembalikan ke default: ${rotation.passwordPlain}`,
        user: await getAdminUserById(userId),
      });
    }

    if (typeof body.password === "string" && body.password.length > 0) {
      if (body.password.length < 8) {
        return NextResponse.json(
          { error: "Password baru minimal 8 karakter." },
          { status: 400 },
        );
      }
      updatePayload.passwordHash = hashPassword(body.password);
      updatePayload.passwordPlain = body.password;
    }

    const updated = await updateAdminUser(userId, updatePayload);
    if (!updated) {
      return NextResponse.json({ error: "Gagal memperbarui akun admin." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Akun "${updatePayload.username || existingUser.username}" berhasil diperbarui.`,
      user: updated,
    });
  } catch (error) {
    console.error("Gagal memperbarui akun admin:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui akun admin." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteParams) {
  const session = getAdminSession(request);
  if (!session) {
    return unauthorizedAdminResponse();
  }
  if (session.role !== "superadmin") {
    return forbiddenAdminResponse("Hanya Superadmin yang dapat menghapus akun admin.");
  }

  const { id } = await context.params;
  const userId = parseInt(id, 10);
  if (Number.isNaN(userId) || userId <= 0) {
    return NextResponse.json({ error: "ID admin tidak valid." }, { status: 400 });
  }

  // Superadmin tidak boleh menghapus akunnya sendiri
  if (session.id === userId) {
    return NextResponse.json(
      { error: "Anda tidak dapat menghapus akun Superadmin Anda sendiri." },
      { status: 400 },
    );
  }

  try {
    const existingUser = await getAdminUserById(userId);
    if (!existingUser) {
      return NextResponse.json({ error: "Akun admin tidak ditemukan." }, { status: 404 });
    }

    if (existingUser.role === "superadmin") {
      return NextResponse.json(
        { error: "Akun Superadmin tidak dapat dihapus." },
        { status: 403 },
      );
    }

    await deleteAdminUser(userId);
    return NextResponse.json({
      success: true,
      message: `Akun admin "${existingUser.username}" berhasil dihapus.`,
    });
  } catch (error) {
    console.error("Gagal menghapus akun admin:", error);
    return NextResponse.json(
      { error: "Gagal menghapus akun admin dari database." },
      { status: 500 },
    );
  }
}
