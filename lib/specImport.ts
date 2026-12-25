const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const textToHtml = (text: string) => text.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => `<p>${escapeHtml(line)}</p>`).join("");

async function pdfToHtml(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const content = await (await pdf.getPage(number)).getTextContent();
    pages.push(content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "")).join(""));
  }
  return textToHtml(pages.join("\n"));
}

// Turns a DOCX, PDF, TXT or MD specification sheet into HTML.
export async function specToHtml(file: File): Promise<string> {
  const type = file.name.split(".").pop()?.toLowerCase();
  let html = "";
  if (type === "docx") html = (await (await import("mammoth")).convertToHtml({ arrayBuffer: await file.arrayBuffer() })).value;
  else if (type === "pdf") html = await pdfToHtml(await file.arrayBuffer());
  else if (type === "txt" || type === "md") html = textToHtml(await file.text());
  else throw new Error("Choose a DOCX, PDF, TXT or MD file.");
  if (!html) throw new Error("No readable text was found in that file.");
  return html;
}
