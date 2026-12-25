"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { canvasDraw, encodeReceipt } from "@/lib/escpos";
import { canPrintDirectly, connectPrinter, printBytes, savePrinter, usePrinter, type PrinterSetup } from "@/lib/printer";
import { Check, Field, Modal } from "../ui";

const reason = (problem: unknown) => (problem instanceof Error ? problem.message : "The printer could not be used.");

export default function PrinterPanel({ width, onClose }: { width: 58 | 80; onClose: () => void }) {
  const printer = usePrinter();
  const can = canPrintDirectly();
  const [baudRate, setBaudRate] = useState(9600);
  const [busy, setBusy] = useState(false);
  async function connect(kind: PrinterSetup["kind"]) {
    try { savePrinter(await connectPrinter(kind, baudRate)); }
    catch (problem) { if (!(problem instanceof DOMException && problem.name === "NotFoundError")) toast.error(reason(problem)); } // NotFoundError: the list was closed.
  }
  async function test() {
    setBusy(true);
    try { await printBytes(printer!, encodeReceipt([{ center: "CAMX", bold: true, big: true }, { center: "Printer test" }, { center: "මුද්‍රණ පරීක්ෂණය" }, { rule: true }, { left: "Left", right: "Right" }, { barcode: "CAMX-TEST" }], width, { draw: canvasDraw(width), openDrawer: printer!.drawer })); toast.success("Sent to the printer."); }
    catch (problem) { toast.error(reason(problem)); }
    setBusy(false);
  }
  return (
    <Modal title="Receipt printer" onClose={onClose}>
      {printer ? <div className="space-y-4"><p>Connected: <strong>{printer.name}</strong></p>
        <Check label="Print a receipt after every sale" checked={printer.automatic} onChange={(automatic) => savePrinter({ ...printer, automatic })} />
        <Check label="Open the cash drawer after cash sales" checked={printer.drawer} onChange={(drawer) => savePrinter({ ...printer, drawer })} />
        <div className="flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={test} className="btn btn-primary">{busy ? "Printing…" : "Print a test"}</button><button type="button" onClick={() => savePrinter(null)} className="btn btn-outline">Forget this printer</button></div>
        <p className="text-sm text-subtle">Paper width: {width} mm. An admin can change it in the receipt settings.</p></div>
      : can.usb || can.serial ? <div className="space-y-4"><p className="text-subtle">Connect a thermal printer that understands ESC/POS to print without the print dialog. Without one, “Print receipt” uses the printers of this computer.</p>
        <div className="flex flex-wrap gap-3">{can.usb && <button type="button" onClick={() => connect("usb")} className="btn btn-primary">Connect by USB</button>}</div>
        {can.serial && <div className="flex flex-wrap items-end gap-3"><Field label="Speed (baud)"><select value={baudRate} onChange={(event) => setBaudRate(Number(event.target.value))} className="field">{[9600, 19200, 38400, 57600, 115200].map((rate) => <option key={rate}>{rate}</option>)}</select></Field><button type="button" onClick={() => connect("serial")} className="btn btn-outline">Connect by serial or Bluetooth port</button></div>}
        <p className="text-sm text-subtle">On Windows, a printer with its own driver installed often cannot be opened by USB. Use its serial port, or print with the print dialog.</p></div>
      : <p>This browser cannot reach a printer directly. Use Chrome or Edge on a computer, or print with the print dialog.</p>}
    </Modal>
  );
}
