import { formatPrice } from "@/lib/shop";

export default function Totals({ subtotal, shipping, discount = 0, total, shippingLabel = "Delivery" }: { subtotal: number; shipping: number; discount?: number; total: number; shippingLabel?: string }) {
  return (
    <dl className="space-y-2.5 text-sm">
      <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
      {discount > 0 && <div className="flex justify-between text-emerald-700 dark:text-emerald-400"><dt>Discount</dt><dd>−{formatPrice(discount)}</dd></div>}
      <div className="flex justify-between"><dt>{shippingLabel}</dt><dd>{shipping ? formatPrice(shipping) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
    </dl>
  );
}
