import { NextResponse } from "next/server";
import { isPrintingFile, savePrintingFile } from "@/lib/printing-files";

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "File printing tidak dapat dibaca." }, { status: 400 });
  }
  const entries = form.getAll("files").filter((value): value is File => isPrintingFile(value));
  if (!entries.length) return NextResponse.json({ error: "Pilih minimal satu file dengan format JPG, JPEG, PNG, PDF, DOCX, atau XLSX." }, { status: 400 });
  try {
    const saved = await Promise.all(entries.map(savePrintingFile));
    return NextResponse.json({ files: saved }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "File printing gagal disimpan." }, { status: 500 });
  }
}
