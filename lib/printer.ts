import { useSyncExternalStore } from "react";

// Sends bytes straight to a receipt printer from Chrome or Edge, without the print dialog.
export type PrinterSetup = { kind: "usb" | "serial"; name: string; baudRate: number; automatic: boolean; drawer: boolean; usb?: { vendorId: number; productId: number } };

type Endpoint = { endpointNumber: number; direction: "in" | "out"; type: string };
type UsbDevice = { vendorId: number; productId: number; productName?: string; opened: boolean; configuration: { interfaces: { interfaceNumber: number; alternates: { alternateSetting: number; interfaceClass: number; endpoints: Endpoint[] }[] }[] } | null; open(): Promise<void>; close(): Promise<void>; selectConfiguration(value: number): Promise<void>; claimInterface(number: number): Promise<void>; releaseInterface(number: number): Promise<void>; selectAlternateInterface(number: number, setting: number): Promise<void>; transferOut(endpoint: number, data: BufferSource): Promise<{ status: string }> };
type SerialPort = { writable: WritableStream<Uint8Array> | null; open(options: { baudRate: number }): Promise<void>; close(): Promise<void> };
type Hardware = { usb?: { requestDevice(options: { filters: { classCode: number }[] }): Promise<UsbDevice>; getDevices(): Promise<UsbDevice[]> }; serial?: { requestPort(): Promise<SerialPort>; getPorts(): Promise<SerialPort[]> } };

const KEY = "CAMX_PRINTER";
const PRINTER_CLASS = 7;
const hardware = () => (typeof navigator === "undefined" ? {} : (navigator as unknown as Hardware));
export const canPrintDirectly = () => ({ usb: Boolean(hardware().usb), serial: Boolean(hardware().serial) });

let known: { raw: string | null; value: PrinterSetup | null } = { raw: null, value: null };
export function getPrinter(): PrinterSetup | null {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(KEY); } catch { return null; }
  if (raw !== known.raw) { let value = null; try { value = JSON.parse(raw || "null"); } catch { /* Treated as not set up. */ } known = { raw, value }; }
  return known.value;
}
export function savePrinter(setup: PrinterSetup | null) {
  try { if (setup) window.localStorage.setItem(KEY, JSON.stringify(setup)); else window.localStorage.removeItem(KEY); } catch { return; }
  window.dispatchEvent(new Event("storage"));
}
const subscribe = (change: () => void) => { window.addEventListener("storage", change); return () => window.removeEventListener("storage", change); };
export const usePrinter = () => useSyncExternalStore(subscribe, getPrinter, () => null);

// The browser asks which device to use, and remembers the permission for this site.
export async function connectPrinter(kind: PrinterSetup["kind"], baudRate = 9600): Promise<PrinterSetup> {
  const options = { baudRate, automatic: true, drawer: false };
  if (kind === "serial") { await hardware().serial!.requestPort(); return { kind, name: "Serial printer", ...options }; }
  const device = await hardware().usb!.requestDevice({ filters: [{ classCode: PRINTER_CLASS }] });
  return { kind, name: device.productName || "USB printer", usb: { vendorId: device.vendorId, productId: device.productId }, ...options };
}

async function sendUsb(setup: PrinterSetup, bytes: Uint8Array<ArrayBuffer>) {
  const device = (await hardware().usb?.getDevices())?.find((item) => item.vendorId === setup.usb?.vendorId && item.productId === setup.usb.productId);
  if (!device) throw new Error("The printer was not found. Check that it is on and connected.");
  await device.open();
  try {
    if (!device.configuration) await device.selectConfiguration(1);
    const found = device.configuration?.interfaces.flatMap((entry) => entry.alternates.map((alternate) => ({ number: entry.interfaceNumber, alternate, out: alternate.endpoints.find((end) => end.direction === "out" && end.type === "bulk") }))).find((entry) => entry.alternate.interfaceClass === PRINTER_CLASS && entry.out);
    if (!found) throw new Error("This device cannot be printed to directly.");
    await device.claimInterface(found.number);
    if (found.alternate.alternateSetting) await device.selectAlternateInterface(found.number, found.alternate.alternateSetting);
    for (let at = 0; at < bytes.length; at += 4096) if ((await device.transferOut(found.out!.endpointNumber, bytes.slice(at, at + 4096))).status !== "ok") throw new Error("The printer stopped answering.");
    await device.releaseInterface(found.number);
  } finally { await device.close(); }
}
async function sendSerial(setup: PrinterSetup, bytes: Uint8Array<ArrayBuffer>) {
  const [port] = (await hardware().serial?.getPorts()) || [];
  if (!port) throw new Error("The printer was not found. Connect it again.");
  await port.open({ baudRate: setup.baudRate });
  try { const writer = port.writable!.getWriter(); await writer.write(bytes); await writer.close(); }
  finally { await port.close(); }
}
let queue: Promise<unknown> = Promise.resolve();
// One job at a time: a printer can only be opened once. A printer that is stuck gives up after a while.
export function printBytes(setup: PrinterSetup, bytes: Uint8Array): Promise<void> {
  const job = queue.catch(() => {}).then(() => {
    let timer: ReturnType<typeof setTimeout>;
    const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("The printer did not answer. Check the paper and the cable.")), 15000); });
    return Promise.race([(setup.kind === "usb" ? sendUsb : sendSerial)(setup, Uint8Array.from(bytes)), late]).finally(() => clearTimeout(timer));
  });
  queue = job;
  return job;
}
