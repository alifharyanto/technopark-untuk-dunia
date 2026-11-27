"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  FileCheck,
  FileText,
  FileUp,
  Globe,
  Image as ImageIcon,
  Info,
  Link as LinkIcon,
  MessageSquare,
  Paintbrush,
  Printer,
  QrCode,
  RotateCw,
  Sparkles,
  Trash2,
  Type,
  Video,
  Wifi,
  ZoomIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type QrContentType = "link" | "text" | "file" | "whatsapp" | "wifi";

export function AdminToolsGenerator() {
  const [activeTab, setActiveTab] = useState<"qr" | "pdf">("qr");

  // ==========================================
  // QR CODE GENERATOR STATE
  // ==========================================
  const [qrContentType, setQrContentType] = useState<QrContentType>("link");

  // Inputs
  const [urlInput, setUrlInput] = useState("https://smkwirabuana.sch.id");
  const [textInput, setTextInput] = useState("Teaching Factory SMK Wira Buana - Untuk Dunia");

  // WhatsApp
  const [waPhone, setWaPhone] = useState("6285899022094");
  const [waMessage, setWaMessage] = useState("Halo admin TeFa, saya ingin menanyakan layanan service/printing.");

  // WiFi
  const [wifiSsid, setWifiSsid] = useState("WiraBuana-TeFa-5G");
  const [wifiPassword, setWifiPassword] = useState("");
  const [wifiEncryption, setWifiEncryption] = useState<"WPA" | "WEP" | "nopass">("WPA");

  // File
  const [fileDataUrl, setFileDataUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<number>(0);
  const [fileIsTooLargeForQr, setFileIsTooLargeForQr] = useState<boolean>(false);
  const [fileCloudUrl, setFileCloudUrl] = useState<string>("");

  // QR Customization
  const [qrSize, setQrSize] = useState<number>(300);
  const [qrFgColor, setQrFgColor] = useState<string>("#0f172a");
  const [qrBgColor, setQrBgColor] = useState<string>("#ffffff");
  const [qrErrorLevel, setQrErrorLevel] = useState<"L" | "M" | "Q" | "H">("M");
  const [includeMargin, setIncludeMargin] = useState<boolean>(true);

  // QR Export Status
  const [copied, setCopied] = useState<boolean>(false);
  const [qrTitle, setQrTitle] = useState<string>("QR-Code");

  // Calculate QR value string based on active content type
  function getQrValue(): string {
    switch (qrContentType) {
      case "link":
        return urlInput.trim() || "https://";
      case "text":
        return textInput || " ";
      case "whatsapp": {
        const cleanPhone = waPhone.replace(/\D/g, "");
        const formattedPhone = cleanPhone.startsWith("0") ? "62" + cleanPhone.slice(1) : cleanPhone;
        const encodedMsg = encodeURIComponent(waMessage.trim());
        return `https://wa.me/${formattedPhone}${encodedMsg ? `?text=${encodedMsg}` : ""}`;
      }
      case "wifi":
        return `WIFI:S:${wifiSsid};T:${wifiEncryption};P:${wifiPassword};;`;
      case "file":
        if (fileCloudUrl.trim()) return fileCloudUrl.trim();
        if (fileDataUrl && !fileIsTooLargeForQr) return fileDataUrl;
        return fileCloudUrl.trim() || fileName || "Belum ada berkas";
      default:
        return urlInput;
    }
  }

  const currentQrValue = getQrValue();

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(file.size);
    setQrTitle(`QR-${file.name.replace(/\.[^/.]+$/, "")}`);

    // QR max capacity is ~2.9KB. If smaller, convert to Data URL
    if (file.size <= 2800) {
      setFileIsTooLargeForQr(false);
      const reader = new FileReader();
      reader.onload = (event) => {
        setFileDataUrl(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setFileIsTooLargeForQr(true);
      setFileDataUrl("");
    }
  }

  // Download QR Raster (PNG, JPEG, WebP)
  function downloadRaster(format: "png" | "jpeg" | "webp") {
    const canvas = document.getElementById("admin-qr-canvas") as HTMLCanvasElement | null;
    if (!canvas) return;

    let dataUrl: string;
    if (format === "jpeg") {
      // JPEG requires solid background to avoid turning transparent pixels into black
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const ctx = tempCanvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = qrBgColor || "#ffffff";
        ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        ctx.drawImage(canvas, 0, 0);
        dataUrl = tempCanvas.toDataURL("image/jpeg", 0.95);
      } else {
        dataUrl = canvas.toDataURL("image/jpeg", 0.95);
      }
    } else {
      dataUrl = canvas.toDataURL(`image/${format}`, 0.95);
    }

    const link = document.createElement("a");
    const safeName = (qrTitle.trim() || "qr-code").replace(/[^a-zA-Z0-9_-]/g, "_");
    link.download = `${safeName}.${format === "jpeg" ? "jpg" : format}`;
    link.href = dataUrl;
    link.click();
  }

  // Download QR Vector (SVG)
  function downloadSvg() {
    const svgNode = document.getElementById("admin-qr-svg");
    if (!svgNode) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgNode);
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    const safeName = (qrTitle.trim() || "qr-code").replace(/[^a-zA-Z0-9_-]/g, "_");
    link.download = `${safeName}.svg`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Copy QR Image to Clipboard
  async function copyQrImage() {
    const canvas = document.getElementById("admin-qr-canvas") as HTMLCanvasElement | null;
    if (!canvas) return;

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        if (navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } else {
          alert("Browser tidak mendukung salin gambar langsung. Silakan gunakan tombol Unduh.");
        }
      } catch {
        alert("Gagal menyalin gambar ke papan klip.");
      }
    }, "image/png");
  }

  // ==========================================
  // PDF GENERATOR (BROWSER NATIVE) STATE
  // ==========================================
  type PdfDocumentSource = "upload" | "editor";
  const [pdfSource, setPdfSource] = useState<PdfDocumentSource>("upload");

  // Document inputs
  const [docTitle, setDocTitle] = useState("Laporan / Dokumen Cetak");
  const [docSubtitle, setDocSubtitle] = useState("SMK Wira Buana · Teaching Factory");
  const [docDate, setDocDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [docContent, setDocContent] = useState(
    "Dokumen ini dibuat langsung menggunakan Generator PDF di browser.\n\n" +
    "Fitur ini memungkinkan pembuatan dokumen atau konversi gambar dan teks ke dalam format PDF " +
    "secara instan tanpa mengunggah berkas ke database server.\n\n" +
    "Semua proses berlangsung di sisi klien (browser) untuk menjaga privasi dan kecepatan maksimal."
  );

  // Uploaded media files for PDF
  const [pdfFiles, setPdfFiles] = useState<Array<{ name: string; url: string; isImage: boolean; textContent?: string }>>([]);

  // PDF Page Settings
  const [paperSize, setPaperSize] = useState<"A4" | "F4" | "Letter">("A4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [margins, setMargins] = useState<"normal" | "narrow" | "none">("normal");
  const [showHeader, setShowHeader] = useState(true);
  const [showFooterDate, setShowFooterDate] = useState(true);

  // Handle uploaded files for PDF
  function handlePdfFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: Array<{ name: string; url: string; isImage: boolean; textContent?: string }> = [];

    Array.from(files).forEach((file) => {
      const isImg = file.type.startsWith("image/");
      const isText = file.type.startsWith("text/") || /\.(txt|md|csv|json|html|log)$/i.test(file.name);

      if (isImg) {
        const url = URL.createObjectURL(file);
        newFiles.push({ name: file.name, url, isImage: true });
      } else if (isText) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const text = (event.target?.result as string) || "";
          setPdfFiles((prev) => [
            ...prev,
            { name: file.name, url: "", isImage: false, textContent: text },
          ]);
        };
        reader.readAsText(file);
      } else {
        // Other files
        const url = URL.createObjectURL(file);
        newFiles.push({ name: file.name, url, isImage: false });
      }
    });

    if (newFiles.length > 0) {
      setPdfFiles((prev) => [...prev, ...newFiles]);
    }
  }

  function removePdfFile(index: number) {
    setPdfFiles((prev) => {
      const removed = prev[index];
      if (removed?.url) URL.revokeObjectURL(removed.url);
      return prev.filter((_, i) => i !== index);
    });
  }

  // Native Browser Print to PDF
  function printToPdf() {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    const marginValue = margins === "normal" ? "15mm" : margins === "narrow" ? "8mm" : "0mm";
    const pageSizeSpec = `${paperSize} ${orientation}`;

    // Build pages content
    let contentHtml = "";

    if (pdfSource === "editor") {
      const formattedDate = new Date(docDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      contentHtml = `
        <div class="pdf-document">
          ${showHeader ? `
            <div class="pdf-header">
              <h1>${docTitle || "Dokumen"}</h1>
              ${docSubtitle ? `<div class="pdf-subtitle">${docSubtitle}</div>` : ""}
              ${showFooterDate ? `<div class="pdf-date">${formattedDate}</div>` : ""}
            </div>
          ` : ""}
          <div class="pdf-body">
            ${docContent.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br/>")}</p>`).join("")}
          </div>
          ${showFooterDate ? `
            <div class="pdf-footer">
              <span>Dicetak via Untuk Dunia · TeFa SMK Wira Buana</span>
              <span>${formattedDate}</span>
            </div>
          ` : ""}
        </div>
      `;
    } else {
      // Uploaded files
      if (pdfFiles.length === 0) {
        contentHtml = `<div class="pdf-empty"><p>Tidak ada berkas yang diunggah.</p></div>`;
      } else {
        contentHtml = pdfFiles
          .map((file, idx) => {
            if (file.isImage) {
              return `
                <div class="pdf-page-image">
                  ${showHeader ? `<div class="pdf-header-compact"><strong>${file.name}</strong> <span>Halaman ${idx + 1} dari ${pdfFiles.length}</span></div>` : ""}
                  <img src="${file.url}" alt="${file.name}" />
                </div>
              `;
            } else if (file.textContent) {
              return `
                <div class="pdf-document">
                  ${showHeader ? `
                    <div class="pdf-header">
                      <h1>${file.name}</h1>
                      <div class="pdf-subtitle">Dokumen Teks · Halaman ${idx + 1}</div>
                    </div>
                  ` : ""}
                  <pre class="pdf-text-block">${file.textContent}</pre>
                </div>
              `;
            }
            return `
              <div class="pdf-document">
                <div class="pdf-header"><h1>${file.name}</h1></div>
                <p>Lampiran berkas.</p>
              </div>
            `;
          })
          .join("");
      }
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>${docTitle || "Dokumen PDF"}</title>
          <style>
            @page {
              size: ${pageSizeSpec};
              margin: ${marginValue};
            }
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
            }
            html, body {
              background: #ffffff;
              color: #111827;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              font-size: 13pt;
              line-height: 1.6;
              width: 100%;
            }
            .pdf-document {
              padding: ${margins === "none" ? "10mm" : "0"};
              page-break-after: always;
              break-after: page;
            }
            .pdf-document:last-child {
              page-break-after: avoid;
              break-after: avoid;
            }
            .pdf-page-image {
              width: 100%;
              min-height: 98vh;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              page-break-after: always;
              break-after: page;
              padding: ${margins === "none" ? "0" : "5mm"};
            }
            .pdf-page-image:last-child {
              page-break-after: avoid;
              break-after: avoid;
            }
            .pdf-page-image img {
              max-width: 100%;
              max-height: 90vh;
              width: auto;
              height: auto;
              object-fit: contain;
              display: block;
              margin: auto;
            }
            .pdf-header-compact {
              width: 100%;
              display: flex;
              justify-content: space-between;
              font-size: 9pt;
              color: #6b7280;
              padding-bottom: 4mm;
              border-bottom: 1px solid #e5e7eb;
              margin-bottom: 5mm;
            }
            .pdf-header {
              border-bottom: 2px solid #0f172a;
              padding-bottom: 5mm;
              margin-bottom: 8mm;
            }
            .pdf-header h1 {
              font-size: 20pt;
              font-weight: 700;
              color: #0f172a;
              line-height: 1.2;
            }
            .pdf-subtitle {
              font-size: 11pt;
              color: #475569;
              margin-top: 2mm;
            }
            .pdf-date {
              font-size: 9pt;
              color: #64748b;
              margin-top: 2mm;
            }
            .pdf-body p {
              margin-bottom: 4mm;
              text-align: justify;
            }
            .pdf-text-block {
              font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
              font-size: 9.5pt;
              line-height: 1.5;
              white-space: pre-wrap;
              word-break: break-word;
              background: #f8fafc;
              padding: 5mm;
              border-radius: 2mm;
              border: 1px solid #e2e8f0;
            }
            .pdf-footer {
              margin-top: 10mm;
              padding-top: 4mm;
              border-top: 1px solid #e2e8f0;
              display: flex;
              justify-content: space-between;
              font-size: 9pt;
              color: #94a3b8;
            }
          </style>
        </head>
        <body>
          ${contentHtml}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        alert("Gagal membuka jendela cetak.");
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 3000);
      }
    }, 350);
  }

  return (
    <div className="space-y-6">
      {/* Tab Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer",
              activeTab === "qr"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
            onClick={() => setActiveTab("qr")}
          >
            <QrCode size={17} />
            <span>Generator QR Code</span>
          </button>
          <button
            type="button"
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer",
              activeTab === "pdf"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
            onClick={() => setActiveTab("pdf")}
          >
            <FileText size={17} />
            <span>Generator & Cetak PDF</span>
          </button>
        </div>
        <div className="text-xs text-muted-foreground px-3 py-1 flex items-center gap-1.5">
          <Sparkles size={14} className="text-primary" />
          <span>Fitur Bawaan Browser · Tanpa Database</span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: GENERATOR QR CODE                                  */}
      {/* ========================================================= */}
      {activeTab === "qr" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Form & Settings */}
          <div className="lg:col-span-7 space-y-5">
            <section className="admin-panel p-5 rounded-xl border border-border bg-card shadow-sm space-y-5">
              <div>
                <h3 className="font-bold text-base text-foreground">Isi Konten QR Code</h3>
                <p className="text-xs text-muted-foreground">Pilih jenis data yang ingin dimasukkan ke dalam QR Code.</p>
              </div>

              {/* Content Type Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <button
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer text-center",
                    qrContentType === "link"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setQrContentType("link")}
                >
                  <Globe size={18} />
                  <span>Tautan / Link</span>
                </button>
                <button
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer text-center",
                    qrContentType === "text"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setQrContentType("text")}
                >
                  <Type size={18} />
                  <span>Teks Bebas</span>
                </button>
                <button
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer text-center",
                    qrContentType === "file"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setQrContentType("file")}
                >
                  <FileUp size={18} />
                  <span>File / Media</span>
                </button>
                <button
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer text-center",
                    qrContentType === "whatsapp"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setQrContentType("whatsapp")}
                >
                  <MessageSquare size={18} />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer text-center",
                    qrContentType === "wifi"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setQrContentType("wifi")}
                >
                  <Wifi size={18} />
                  <span>Akses WiFi</span>
                </button>
              </div>

              {/* Dynamic Content Inputs */}
              <div className="space-y-4 pt-1">
                {qrContentType === "link" && (
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Alamat Web / URL *</Label>
                    <div className="flex gap-2">
                      <Input
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://contoh.com atau link Google Drive/Youtube"
                        className="font-mono text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[11px] text-muted-foreground">Template cepat:</span>
                      <button
                        type="button"
                        className="text-[11px] px-2 py-0.5 rounded bg-muted hover:bg-accent text-foreground font-medium"
                        onClick={() => setUrlInput("https://smkwirabuana.sch.id")}
                      >
                        Web SMK Wira Buana
                      </button>
                      <button
                        type="button"
                        className="text-[11px] px-2 py-0.5 rounded bg-muted hover:bg-accent text-foreground font-medium"
                        onClick={() => setUrlInput("https://drive.google.com")}
                      >
                        Google Drive
                      </button>
                      <button
                        type="button"
                        className="text-[11px] px-2 py-0.5 rounded bg-muted hover:bg-accent text-foreground font-medium"
                        onClick={() => setUrlInput("https://youtube.com")}
                      >
                        YouTube
                      </button>
                    </div>
                  </div>
                )}

                {qrContentType === "text" && (
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Isi Teks / Catatan *</Label>
                    <Textarea
                      rows={4}
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Masukkan catatan servis, nomor serial, alamat, atau pesan yang ingin ditampilkan saat QR dipindai."
                    />
                    <span className="text-[11px] text-muted-foreground block text-right">
                      {textInput.length} karakter
                    </span>
                  </div>
                )}

                {qrContentType === "file" && (
                  <div className="space-y-3">
                    <Label className="text-xs font-semibold">Pilih Berkas Dari Perangkat</Label>
                    <div className="border-2 border-dashed border-border rounded-xl p-5 text-center hover:bg-muted/30 transition-colors">
                      <input
                        type="file"
                        id="qr-file-picker"
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                      <label htmlFor="qr-file-picker" className="cursor-pointer space-y-2 block">
                        <div className="w-10 h-10 mx-auto rounded-full bg-primary/10 text-primary flex items-center justify-center">
                          <FileUp size={20} />
                        </div>
                        <div className="text-sm font-medium">Klik untuk memilih berkas apa saja</div>
                        <div className="text-xs text-muted-foreground">
                          Gambar (JPG/PNG), Dokumen, Video, Audio, atau File lainnya
                        </div>
                      </label>
                    </div>

                    {fileName && (
                      <div className="p-3 rounded-lg border border-border bg-muted/20 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileCheck size={16} className="text-emerald-500 shrink-0" />
                          <div className="truncate">
                            <span className="font-semibold block truncate">{fileName}</span>
                            <span className="text-muted-foreground text-[11px]">
                              {(fileSize / 1024).toFixed(1)} KB
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => {
                            setFileName("");
                            setFileSize(0);
                            setFileDataUrl("");
                            setFileIsTooLargeForQr(false);
                          }}
                        >
                          <Trash2 size={14} className="text-destructive" />
                        </Button>
                      </div>
                    )}

                    {fileIsTooLargeForQr && (
                      <Alert className="bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs">
                        <Info size={15} />
                        <AlertDescription className="space-y-1">
                          <p>
                            Berkas ini berukuran <strong>{(fileSize / 1024).toFixed(1)} KB</strong>.
                            Kapasitas QR Code standar optimal untuk data teks/URL di bawah ~3 KB.
                          </p>
                          <p>
                            Untuk file besar (video, gambar resolusi tinggi, atau PDF), unggah ke penyimpanan awan
                            (Google Drive, Dropbox, YouTube) lalu masukkan tautannya di bawah:
                          </p>
                          <div className="pt-2">
                            <Input
                              value={fileCloudUrl}
                              onChange={(e) => setFileCloudUrl(e.target.value)}
                              placeholder="https://drive.google.com/file/d/..."
                              className="text-xs bg-background text-foreground"
                            />
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}

                {qrContentType === "whatsapp" && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Nomor WhatsApp *</Label>
                      <Input
                        value={waPhone}
                        onChange={(e) => setWaPhone(e.target.value)}
                        placeholder="Contoh: 6285899022094 atau 085899022094"
                        className="font-mono text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Pesan Awal (Opsional)</Label>
                      <Textarea
                        rows={2}
                        value={waMessage}
                        onChange={(e) => setWaMessage(e.target.value)}
                        placeholder="Halo, saya ingin menanyakan..."
                      />
                    </div>
                  </div>
                )}

                {qrContentType === "wifi" && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Nama Jaringan (SSID) *</Label>
                      <Input
                        value={wifiSsid}
                        onChange={(e) => setWifiSsid(e.target.value)}
                        placeholder="Contoh: WiFi-Workshop-TeFa"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Kata Sandi WiFi</Label>
                        <Input
                          type="password"
                          value={wifiPassword}
                          onChange={(e) => setWifiPassword(e.target.value)}
                          placeholder="Password WiFi"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Keamanan</Label>
                        <select
                          className="w-full text-xs py-2 px-3 rounded-md border border-border bg-background text-foreground"
                          value={wifiEncryption}
                          onChange={(e) => setWifiEncryption(e.target.value as "WPA" | "WEP" | "nopass")}
                        >
                          <option value="WPA">WPA / WPA2 (Standar)</option>
                          <option value="WEP">WEP</option>
                          <option value="nopass">Tanpa Sandi (Terbuka)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Customization Options */}
            <section className="admin-panel p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Paintbrush size={16} className="text-primary" />
                <h3 className="font-bold text-sm text-foreground">Kustomisasi Desain QR</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Foreground Color */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium flex items-center justify-between">
                    <span>Warna QR</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{qrFgColor}</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={qrFgColor}
                      onChange={(e) => setQrFgColor(e.target.value)}
                      className="w-9 h-9 p-0.5 rounded cursor-pointer border border-border bg-transparent"
                    />
                    <div className="flex gap-1">
                      {["#0f172a", "#1e3a8a", "#047857", "#b91c1c"].map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="w-6 h-6 rounded-full border border-border/80 shadow-xs transition-transform hover:scale-110 cursor-pointer"
                          style={{ backgroundColor: color }}
                          onClick={() => setQrFgColor(color)}
                          aria-label={`Pilih warna ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Background Color */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium flex items-center justify-between">
                    <span>Warna Latar</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{qrBgColor}</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={qrBgColor}
                      onChange={(e) => setQrBgColor(e.target.value)}
                      className="w-9 h-9 p-0.5 rounded cursor-pointer border border-border bg-transparent"
                    />
                    <div className="flex gap-1">
                      {["#ffffff", "#f8fafc", "#fef3c7", "#f1f5f9"].map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="w-6 h-6 rounded-full border border-border/80 shadow-xs transition-transform hover:scale-110 cursor-pointer"
                          style={{ backgroundColor: color }}
                          onClick={() => setQrBgColor(color)}
                          aria-label={`Pilih warna ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Size Slider */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium flex items-center justify-between">
                    <span>Ukuran QR</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{qrSize} px</span>
                  </Label>
                  <input
                    type="range"
                    min="180"
                    max="600"
                    step="20"
                    value={qrSize}
                    onChange={(e) => setQrSize(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>180px</span>
                    <span>300px</span>
                    <span>600px</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Koreksi Kesalahan (Error Correction)</Label>
                  <select
                    className="w-full text-xs py-1.5 px-2.5 rounded border border-border bg-background text-foreground"
                    value={qrErrorLevel}
                    onChange={(e) => setQrErrorLevel(e.target.value as "L" | "M" | "Q" | "H")}
                  >
                    <option value="L">Level L (7% perbaikan - paling renggang)</option>
                    <option value="M">Level M (15% perbaikan - standar)</option>
                    <option value="Q">Level Q (25% perbaikan - tinggi)</option>
                    <option value="H">Level H (30% perbaikan - sangat kuat)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between pt-4">
                  <div>
                    <span className="text-xs font-medium block">Margin / Spasi Putih</span>
                    <span className="text-[11px] text-muted-foreground">Beri jarak batas di tepi QR</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeMargin}
                    onChange={(e) => setIncludeMargin(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Live QR Preview & Download Options */}
          <div className="lg:col-span-5 space-y-5 sticky top-6">
            <section className="admin-panel p-5 rounded-xl border border-border bg-card shadow-sm space-y-5 text-center">
              <div className="flex items-center justify-between text-left">
                <div>
                  <h3 className="font-bold text-base text-foreground">Pratinjau QR Code</h3>
                  <p className="text-xs text-muted-foreground">Langsung siap diunduh dalam beragam format.</p>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </div>

              {/* QR Canvas Display */}
              <div className="p-6 rounded-xl border border-border bg-muted/15 flex flex-col items-center justify-center min-h-[300px]">
                <div
                  className="p-3 rounded-lg shadow-md transition-transform inline-block"
                  style={{ backgroundColor: qrBgColor }}
                >
                  <QRCodeCanvas
                    id="admin-qr-canvas"
                    value={currentQrValue}
                    size={Math.min(qrSize, 320)}
                    fgColor={qrFgColor}
                    bgColor={qrBgColor}
                    level={qrErrorLevel}
                    includeMargin={includeMargin}
                  />
                  {/* Hidden SVG for vector download */}
                  <div className="hidden">
                    <QRCodeSVG
                      id="admin-qr-svg"
                      value={currentQrValue}
                      size={qrSize}
                      fgColor={qrFgColor}
                      bgColor={qrBgColor}
                      level={qrErrorLevel}
                      includeMargin={includeMargin}
                    />
                  </div>
                </div>

                <div className="mt-4 max-w-full">
                  <span className="text-[11px] text-muted-foreground block truncate max-w-[280px]">
                    Isi: <code>{currentQrValue.slice(0, 48)}{currentQrValue.length > 48 ? "..." : ""}</code>
                  </span>
                </div>
              </div>

              {/* File Title Input */}
              <div className="text-left space-y-1">
                <Label className="text-xs font-medium">Nama Berkas Unduhan</Label>
                <Input
                  value={qrTitle}
                  onChange={(e) => setQrTitle(e.target.value)}
                  placeholder="Contoh: QR-Brosur-TeFa"
                  className="text-xs"
                />
              </div>

              {/* Download Buttons Grid (PNG, JPG, WebP, SVG) */}
              <div className="space-y-2 pt-2 border-t border-border/70">
                <div className="text-xs font-semibold text-foreground text-left">Unduh Gambar Bebas Format:</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                    onClick={() => downloadRaster("png")}
                  >
                    <Download size={14} />
                    <span>Unduh PNG</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                    onClick={() => downloadRaster("jpeg")}
                  >
                    <Download size={14} />
                    <span>Unduh JPG</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                    onClick={() => downloadRaster("webp")}
                  >
                    <Download size={14} />
                    <span>Unduh WebP</span>
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold cursor-pointer"
                    onClick={downloadSvg}
                  >
                    <Download size={14} />
                    <span>Unduh SVG (Vektor)</span>
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium cursor-pointer mt-1"
                  onClick={() => void copyQrImage()}
                >
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  <span>{copied ? "Berhasil Disalin ke Clipboard!" : "Salin Gambar QR"}</span>
                </Button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: GENERATOR & CETAK PDF (BROWSER NATIVE)             */}
      {/* ========================================================= */}
      {activeTab === "pdf" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Source Selection & Settings */}
          <div className="lg:col-span-6 space-y-5">
            <section className="admin-panel p-5 rounded-xl border border-border bg-card shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground">Sumber Berkas PDF</h3>
                  <p className="text-xs text-muted-foreground">Pilih berkas dari komputer atau ketik dokumen sendiri.</p>
                </div>
              </div>

              {/* Source Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className={cn(
                    "flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer",
                    pdfSource === "upload"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setPdfSource("upload")}
                >
                  <FileUp size={16} />
                  <span>Unggah Berkas / Gambar</span>
                </button>
                <button
                  type="button"
                  className={cn(
                    "flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-medium transition-all cursor-pointer",
                    pdfSource === "editor"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border hover:bg-muted text-muted-foreground"
                  )}
                  onClick={() => setPdfSource("editor")}
                >
                  <FileText size={16} />
                  <span>Editor Teks Langsung</span>
                </button>
              </div>

              {/* Option A: Upload Files */}
              {pdfSource === "upload" && (
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:bg-muted/30 transition-colors">
                    <input
                      type="file"
                      id="pdf-files-input"
                      multiple
                      accept="image/*,.txt,.md,.csv,.json,.html,.log"
                      className="hidden"
                      onChange={handlePdfFilesSelected}
                    />
                    <label htmlFor="pdf-files-input" className="cursor-pointer space-y-2 block">
                      <div className="w-12 h-12 mx-auto rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        <FileUp size={24} />
                      </div>
                      <div className="text-sm font-semibold">Pilih Berkas atau Gambar</div>
                      <div className="text-xs text-muted-foreground max-w-sm mx-auto">
                        Bisa pilih banyak foto (JPG, PNG, WebP) untuk digabung jadi halaman PDF, atau berkas teks (.txt, .md, .csv).
                      </div>
                    </label>
                  </div>

                  {pdfFiles.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Berkas Terpilih ({pdfFiles.length})</span>
                        <button
                          type="button"
                          className="text-destructive text-[11px] hover:underline cursor-pointer"
                          onClick={() => setPdfFiles([])}
                        >
                          Hapus Semua
                        </button>
                      </div>
                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                        {pdfFiles.map((file, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg border border-border bg-muted/20 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2 truncate">
                              {file.isImage ? (
                                <ImageIcon size={16} className="text-blue-500 shrink-0" />
                              ) : (
                                <FileText size={16} className="text-amber-500 shrink-0" />
                              )}
                              <span className="truncate font-medium">{file.name}</span>
                              <span className="text-[10px] text-muted-foreground px-1.5 py-0.5 rounded bg-muted">
                                Hal {idx + 1}
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => removePdfFile(idx)}
                              aria-label={`Hapus ${file.name}`}
                            >
                              <Trash2 size={13} className="text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Option B: Direct Document Editor */}
              {pdfSource === "editor" && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Judul Dokumen *</Label>
                    <Input
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="Contoh: Laporan Servis Laptop"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Subjudul / Instansi</Label>
                      <Input
                        value={docSubtitle}
                        onChange={(e) => setDocSubtitle(e.target.value)}
                        placeholder="Contoh: SMK Wira Buana - TeFa"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Tanggal Dokumen</Label>
                      <Input
                        type="date"
                        value={docDate}
                        onChange={(e) => setDocDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Isi Teks Dokumen *</Label>
                    <Textarea
                      rows={6}
                      value={docContent}
                      onChange={(e) => setDocContent(e.target.value)}
                      placeholder="Ketik isi laporan atau teks dokumen di sini..."
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Page Settings */}
            <section className="admin-panel p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-foreground">Pengaturan Halaman PDF</h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Ukuran Kertas</Label>
                  <select
                    className="w-full text-xs py-1.5 px-2.5 rounded border border-border bg-background text-foreground"
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as "A4" | "F4" | "Letter")}
                  >
                    <option value="A4">A4 (210 x 297 mm)</option>
                    <option value="F4">F4 / Folio (215 x 330 mm)</option>
                    <option value="Letter">Letter (8.5 x 11 inch)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Orientasi</Label>
                  <select
                    className="w-full text-xs py-1.5 px-2.5 rounded border border-border bg-background text-foreground"
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as "portrait" | "landscape")}
                  >
                    <option value="portrait">Potret (Tegak)</option>
                    <option value="landscape">Lanskap (Mendatar)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Batas Margin</Label>
                  <select
                    className="w-full text-xs py-1.5 px-2.5 rounded border border-border bg-background text-foreground"
                    value={margins}
                    onChange={(e) => setMargins(e.target.value as "normal" | "narrow" | "none")}
                  >
                    <option value="normal">Standar (15 mm)</option>
                    <option value="narrow">Sempit (8 mm)</option>
                    <option value="none">Tanpa Margin (0 mm)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-border/60 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showHeader}
                    onChange={(e) => setShowHeader(e.target.checked)}
                    className="accent-primary rounded"
                  />
                  <span>Tampilkan Header Judul</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showFooterDate}
                    onChange={(e) => setShowFooterDate(e.target.checked)}
                    className="accent-primary rounded"
                  />
                  <span>Tampilkan Footer Tanggal</span>
                </label>
              </div>
            </section>
          </div>

          {/* Right Column: Virtual Sheet Preview & Native Print Action */}
          <div className="lg:col-span-6 space-y-5 sticky top-6">
            <section className="admin-panel p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground">Pratinjau Lembar PDF</h3>
                  <p className="text-xs text-muted-foreground">Tampilan dokumen sebelum dicetak ke PDF.</p>
                </div>
                <div className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                  {paperSize} · {orientation === "portrait" ? "Potret" : "Lanskap"}
                </div>
              </div>

              {/* Virtual Paper Sheet */}
              <div className="bg-muted/30 p-4 rounded-xl border border-border flex justify-center overflow-hidden">
                <div
                  className={cn(
                    "bg-white text-slate-900 rounded shadow-lg p-6 overflow-hidden transition-all text-left",
                    orientation === "portrait" ? "w-[300px] min-h-[420px]" : "w-[420px] min-h-[300px]"
                  )}
                  style={{
                    fontSize: "10px",
                    lineHeight: "1.4",
                  }}
                >
                  {pdfSource === "editor" ? (
                    <div className="space-y-3">
                      {showHeader && (
                        <div className="border-b border-slate-900 pb-2">
                          <h4 className="font-bold text-sm text-slate-900">{docTitle || "Judul Dokumen"}</h4>
                          {docSubtitle && <div className="text-[9px] text-slate-600">{docSubtitle}</div>}
                          {showFooterDate && <div className="text-[8px] text-slate-400 mt-0.5">{docDate}</div>}
                        </div>
                      )}
                      <div className="text-[9.5px] text-slate-700 whitespace-pre-wrap space-y-2">
                        {docContent.slice(0, 400)}
                        {docContent.length > 400 ? "..." : ""}
                      </div>
                      {showFooterDate && (
                        <div className="pt-3 border-t border-slate-200 text-[8px] text-slate-400 flex justify-between">
                          <span>Untuk Dunia TeFa</span>
                          <span>Halaman 1</span>
                        </div>
                      )}
                    </div>
                  ) : pdfFiles.length > 0 ? (
                    <div className="space-y-2">
                      <div className="border-b border-slate-200 pb-1 flex justify-between text-[8px] text-slate-500">
                        <span className="font-semibold truncate">{pdfFiles[0]?.name}</span>
                        <span>1 dari {pdfFiles.length} berkas</span>
                      </div>
                      {pdfFiles[0]?.isImage ? (
                        <div className="h-44 flex items-center justify-center bg-slate-50 rounded overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={pdfFiles[0].url}
                            alt={pdfFiles[0].name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      ) : (
                        <pre className="text-[8px] text-slate-600 bg-slate-50 p-2 rounded max-h-44 overflow-hidden">
                          {pdfFiles[0]?.textContent?.slice(0, 300) || "Dokumen non-gambar"}
                        </pre>
                      )}
                    </div>
                  ) : (
                    <div className="h-44 flex flex-col items-center justify-center text-slate-400 text-center gap-1">
                      <FileUp size={24} />
                      <span className="text-[10px]">Belum ada berkas atau dokumen yang diunggah</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Explanatory Banner */}
              <Alert className="bg-primary/5 border-primary/20 text-xs">
                <Info size={15} className="text-primary" />
                <AlertDescription>
                  Klik tombol di bawah untuk membuka dialog cetak browser.
                  Di menu printer tujuan, pilih <strong>&quot;Save as PDF (Simpan sebagai PDF)&quot;</strong> lalu klik <strong>Simpan</strong>.
                </AlertDescription>
              </Alert>

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="default"
                  className="w-full flex items-center justify-center gap-2 py-3 text-sm font-bold shadow-md cursor-pointer"
                  onClick={printToPdf}
                >
                  <Printer size={17} />
                  <span>Cetak / Simpan sebagai PDF</span>
                </Button>
                <div className="text-[11px] text-muted-foreground text-center">
                  Menggunakan fitur bawaan browser · 100% aman dan langsung tersimpan di komputer Anda.
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
