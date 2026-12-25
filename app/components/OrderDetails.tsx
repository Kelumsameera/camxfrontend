import Image from "next/image";
import { Check } from "lucide-react";
import { isTillSale, paymentLabel, progressOf, statusLabel, statusTone, type Order } from "@/lib/orders";
import { formatPrice, isRemoteUnknown, safeImage } from "@/lib/shop";
import Totals from "./Totals";

const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const StatusPill = ({ status }: { status: string }) => <span className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${statusTone(status)}`}>{statusLabel(status)}</span>;

export default function OrderDetails({ order, placeName }: { order: Order; placeName?: (code: string) => string }) {
  const progress = progressOf(order);
  const reached = (status: string) => order.statusHistory?.find((entry) => entry.status === status)?.at;
  return (
    <div className="space-y-8">
      {progress && (
        <ol aria-label="Order progress" className="grid gap-y-3 sm:grid-cols-6 print:hidden">
          {progress.steps.map((step, index) => {
            const done = index <= progress.current;
            const at = reached(step) || (index === 0 ? order.createdAt : undefined);
            return <li key={step} aria-current={index === progress.current ? "step" : undefined} className="flex items-center gap-3 sm:flex-col sm:items-start"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm ${done ? "bg-secondary text-white" : "bg-muted text-subtle"}`}>{done ? <Check size={15} aria-hidden /> : index + 1}</span><span className={`text-sm ${done ? "font-medium" : "text-subtle"}`}>{index ? statusLabel(step) : "Placed"}{done && at && <span className="block font-normal text-subtle">{date(at)}</span>}</span></li>;
          })}
        </ol>
      )}
      {order.trackingNumber && <p className="rounded-2xl bg-muted p-5">Shipped with <strong>{order.courier || "courier"}</strong>. Tracking number: <strong className="select-all">{order.trackingNumber}</strong></p>}
      {order.returnRequest && <p className="rounded-2xl bg-muted p-5">Return {order.returnRequest.status.toLowerCase()}: {order.returnRequest.reason}</p>}
      <ul className="divide-y divide-border border-y border-border">
        {order.items.map((item, index) => {
          const image = safeImage(item.image);
          return <li key={index} className="flex items-center gap-4 py-4"><Image src={image} alt="" width={64} height={64} unoptimized={isRemoteUnknown(image)} className="size-16 shrink-0 rounded-xl border border-border bg-white object-contain p-1 print:hidden" /><div className="min-w-0 flex-1"><p className="font-medium">{item.name}</p><p className="text-sm text-subtle">{item.variantName && `${item.variantName}, `}{item.quantity} × {formatPrice(item.unitPrice)}</p>{item.preorder && <p className="text-sm font-medium">Pre-order: we send it when it arrives</p>}{Boolean(item.serials?.length) && <p className="break-words text-sm text-subtle">Serial number: {item.serials!.join(", ")}</p>}{item.warrantyUntil && <p className="text-sm text-subtle">Warranty until {date(item.warrantyUntil)}</p>}{placeName && Boolean(item.locations?.length) && <p className="text-sm font-medium">From {item.locations!.map((part) => `${placeName(part.location)} (${part.quantity})`).join(", ")}</p>}</div><p className="font-medium">{formatPrice(item.quantity * item.unitPrice)}</p></li>;
        })}
      </ul>
      <div className="grid gap-8 sm:grid-cols-2">
        <div className="space-y-5 text-sm">
          {isTillSale(order) ? <p className="font-semibold">Sold in store</p> : order.address && <div><h2 className="font-semibold">Deliver to</h2><p className="mt-1 leading-6 text-subtle">{order.name}<br />{order.address}<br />{order.city}, {order.district}<br />{order.phone}</p></div>}
          <div><h2 className="font-semibold">Payment</h2><p className="mt-1 text-subtle">{isTillSale(order) && order.paymentMethod === "CARD" ? "Card" : paymentLabel(order.paymentMethod)}, {order.paymentStatus.toLowerCase()}</p></div>
        </div>
        <Totals subtotal={order.subtotal} shipping={order.shipping} discount={order.discountGiven} total={order.total} />
      </div>
    </div>
  );
}
