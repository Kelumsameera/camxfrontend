import Barcode from "@/app/components/Barcode";
import { dateTime } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import type { Order } from "@/lib/orders";
import type { Location, ReceiptSettings } from "@/lib/stock";

const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => <div className={`flex justify-between gap-3 ${strong ? "py-1 text-[15px] font-bold" : ""}`}><span className="shrink-0">{label}</span><span className="break-words text-right">{value}</span></div>;

// Always black on white, at the width of the paper roll (80 mm rolls print 72 mm, 58 mm rolls print 48 mm).
export default function POSReceipt({ order, settings, received = 0, branch }: { branch?: Location; order: Order & { customerPhone?: string }; settings: ReceiptSettings; received?: number }) {
  const line = "my-2 border-t border-dashed border-black";
  return (
    <article id="pos-receipt-content" aria-label="Receipt" className="mx-auto bg-white p-3 font-mono text-[11px] leading-snug text-black print:p-0" style={{ width: settings.width === 58 ? "48mm" : "72mm" }}>
      <header className="text-center"><p className="text-xl font-bold tracking-widest">CAMX</p><p className="whitespace-pre-line">{settings.header}</p>{branch && <p className="mt-1">{[branch.name, branch.address, branch.phone].filter(Boolean).join(", ")}</p>}</header>
      <hr className={line} />
      <Row label="Order" value={order.orderId.slice(0, 12)} /><Row label="Date" value={dateTime(order.createdAt)} />{order.customerName && <Row label="Customer" value={order.customerName} />}{order.customerPhone && <Row label="Phone" value={order.customerPhone} />}<Row label="Paid by" value={order.paymentMethod === "CARD" ? "Card" : "Cash"} />
      <hr className={line} />
      <ul className="space-y-1.5">{order.items.map((item, index) => <li key={index}><p>{item.name}{item.variantName && ` (${item.variantName})`}</p><Row label={`${item.quantity} × ${formatPrice(item.unitPrice)}`} value={formatPrice(item.quantity * item.unitPrice)} />{Boolean(item.serials?.length) && <p className="break-words">S/N {item.serials!.join(", ")}</p>}{Boolean(item.warrantyMonths) && <p>Warranty {item.warrantyMonths} months</p>}</li>)}</ul>
      <hr className={line} />
      <Row label="Subtotal" value={formatPrice(order.subtotal)} />{Boolean(order.discountGiven) && <Row label="Discount" value={`-${formatPrice(order.discountGiven)}`} />}<Row label="TOTAL" value={formatPrice(order.total)} strong />
      {received > 0 && received >= order.total && <><Row label="Cash received" value={formatPrice(received)} /><Row label="Change" value={formatPrice(received - order.total)} /></>}
      <hr className={line} />
      <footer className="text-center"><p className="font-bold">THANK YOU</p><p className="whitespace-pre-line">{settings.footer}</p>{settings.showBarcode && <Barcode value={order.orderId.slice(0, 12)} className="mt-3" label={false} />}</footer>
    </article>
  );
}
