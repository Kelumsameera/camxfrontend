import { useEffect, useRef } from "react";

const MAX_GAP = 50; // Milliseconds between two keys. Scanners need 1 to 20, people about 100 or more.
const MIN_LENGTH = 4;

// Barcode scanners act as keyboards: they type the code very fast and finish with Enter.
export class ScanReader {
  private text = "";
  private last = 0;
  // Returns the code when this key completes a scan.
  key(key: string, time: number): string | null {
    const fast = time - this.last <= MAX_GAP;
    this.last = time;
    if (key === "Enter") { const code = fast ? this.text : ""; this.text = ""; return code.length >= MIN_LENGTH ? code : null; }
    if (key.length === 1) this.text = (fast ? this.text : "") + key;
    return null;
  }
}

// UPC-A is EAN-13 with a leading zero, and scanners differ in whether they send that zero.
const plainCode = (code: string) => { const text = code.trim().toLowerCase(); return /^\d{8,14}$/.test(text) ? text.replace(/^0+/, "") : text; };
export const sameCode = (a: string, b: string) => Boolean(a.trim()) && plainCode(a) === plainCode(b);
export const searchCode = plainCode;

// Catches scans while no field is focused. A focused field receives the code itself, as with a keyboard.
export function useScanner(onScan: (code: string) => void) {
  const handler = useRef(onScan);
  useEffect(() => { handler.current = onScan; });
  useEffect(() => {
    const reader = new ScanReader();
    const listen = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.ctrlKey || event.altKey || event.metaKey || target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || document.querySelector("dialog[open]")) return;
      const code = reader.key(event.key, event.timeStamp);
      if (code === null) return;
      event.preventDefault(); // Otherwise Enter would also press the focused button.
      handler.current(code);
    };
    window.addEventListener("keydown", listen, true);
    return () => window.removeEventListener("keydown", listen, true);
  }, []);
}
