import { NextResponse } from "next/server";
import { isAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { getAdminRatings } from "@/lib/db";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorizedAdminResponse();

  const { searchParams } = new URL(request.url);
  const starParam = searchParams.get("star");
  const star = starParam ? parseInt(starParam, 10) : undefined;
  const isHiddenParam = searchParams.get("isHidden");
  let isHidden: boolean | "all" | undefined;
  if (isHiddenParam === "true") isHidden = true;
  else if (isHiddenParam === "false") isHidden = false;
  else if (isHiddenParam === "all") isHidden = "all";

  const search = searchParams.get("search") || undefined;
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? parseInt(limitParam, 10) : 50;
  const offsetParam = searchParams.get("offset");
  const offset = offsetParam ? parseInt(offsetParam, 10) : 0;

  try {
    const data = await getAdminRatings({ star, isHidden, search, limit, offset });
    return NextResponse.json(data);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    console.error("Gagal mengambil data rating admin:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar rating untuk admin." },
      { status: 500 }
    );
  }
}
