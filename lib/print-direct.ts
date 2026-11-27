/**
 * Utility for printing uploaded files/images directly to physical printer devices,
 * avoiding printing web application layouts, dialogs, or dashboard UI.
 */
export function printDirectImage(mediaUrls: string[]) {
  if (typeof window === "undefined") return;

  if (!mediaUrls || mediaUrls.length === 0) {
    window.print();
    return;
  }

  // Create an isolated hidden iframe
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.open(mediaUrls[0], "_blank");
    return;
  }

  const pagesHtml = mediaUrls
    .map((url) => {
      const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(url) || url.startsWith("data:image/");
      if (isImage) {
        return `<div class="print-page"><img src="${url}" alt="Dokumen Cetak" /></div>`;
      }
      return `<div class="print-page"><iframe src="${url}" class="doc-frame"></iframe></div>`;
    })
    .join("");

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>Cetak Dokumen</title>
        <style>
          @page {
            margin: 0;
            size: auto;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          html, body {
            width: 100%;
            height: 100%;
            background: #ffffff;
          }
          .print-page {
            width: 100vw;
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            page-break-after: always;
            break-after: page;
            padding: 0;
          }
          .print-page:last-child {
            page-break-after: avoid;
            break-after: avoid;
          }
          img {
            max-width: 100%;
            max-height: 100%;
            width: auto;
            height: auto;
            object-fit: contain;
            display: block;
            margin: auto;
          }
          .doc-frame {
            width: 100%;
            height: 100%;
            border: none;
          }
        </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
    </html>
  `);
  doc.close();

  const executePrint = () => {
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.open(mediaUrls[0], "_blank");
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 3000);
      }
    }, 250);
  };

  const images = doc.querySelectorAll("img");
  if (images.length === 0) {
    executePrint();
  } else {
    let loaded = 0;
    const total = images.length;
    images.forEach((img) => {
      if (img.complete) {
        loaded++;
        if (loaded === total) executePrint();
      } else {
        img.onload = () => {
          loaded++;
          if (loaded === total) executePrint();
        };
        img.onerror = () => {
          loaded++;
          if (loaded === total) executePrint();
        };
      }
    });
  }
}
