import { NextResponse } from "next/server";
import { getPublicRatings } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const starParam = searchParams.get("star");
  const star = starParam ? parseInt(starParam, 10) : undefined;
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? parseInt(limitParam, 10) : 30;
  const offsetParam = searchParams.get("offset");
  const offset = offsetParam ? parseInt(offsetParam, 10) : 0;

  try {
    const data = await getPublicRatings({ star, limit, offset });
    return NextResponse.json(data);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    console.error("Gagal mengambil data rating publik:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar rating publik." },
      { status: 500 }
    );
  }
}
