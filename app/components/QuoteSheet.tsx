import { formatDay, formatPrice } from "@/lib/shop";
import { quoteTotals, type Quotation } from "@/lib/quotation";

// The printable quotation, used by customers and staff.
export default function QuoteSheet({ quote, shop }: { quote: Quotation; shop: { phone: string; email: string; address: string } }) {
  const priced = quote.items.length > 0 && quote.items.every((item) => item.unitPrice !== null);
  const { customer } = quote;
  return (
    <article className="panel p-6 sm:p-10 print:border-0 print:p-0">
      <header className="flex flex-wrap justify-between gap-6"><div><p className="text-xl font-semibold">CAMX.lk</p><p className="mt-1 text-sm text-subtle">{shop.address}<br />{shop.phone}<br />{shop.email}</p></div><dl className="text-sm sm:text-right"><div><dt className="inline text-subtle">Quotation </dt><dd className="inline font-semibold">{quote.number}</dd></div><div><dt className="inline text-subtle">Date </dt><dd className="inline">{formatDay(quote.createdAt)}</dd></div>{quote.validUntil && <div><dt className="inline text-subtle">Valid until </dt><dd className="inline">{formatDay(quote.validUntil)}</dd></div>}</dl></header>
      <p className="mt-8 text-sm"><span className="text-subtle">For</span><br /><strong className="font-semibold">{customer.name}</strong>{customer.company && <><br />{customer.company}</>}{customer.address && <><br />{[customer.address, customer.city, customer.district].filter(Boolean).join(", ")}</>}</p>
      {quote.items.length > 0 && <div role="region" aria-label="Quotation items" tabIndex={0} className="mt-8 overflow-x-auto"><table className="w-full min-w-[30rem] text-left text-sm [&_td]:py-3 [&_th]:py-3 [&_th]:font-medium"><thead className="border-b border-border text-subtle"><tr><th scope="col">Item</th><th scope="col" className="text-right">Quantity</th><th scope="col" className="text-right">Unit price</th><th scope="col" className="text-right">Amount</th></tr></thead>
        <tbody className="divide-y divide-border">{quote.items.map((item, index) => <tr key={index}><td className="pr-4">{item.name}</td><td className="text-right">{item.quantity}</td><td className="text-right">{item.unitPrice === null ? "To be priced" : formatPrice(item.unitPrice)}</td><td className="text-right">{item.unitPrice === null ? "" : formatPrice(item.unitPrice * item.quantity)}</td></tr>)}</tbody></table></div>}
      {priced && quote.status !== "requested" && <dl className="ml-auto mt-4 max-w-xs space-y-2 text-sm">{quoteTotals(quote).map(([label, value]) => <div key={label} className="flex justify-between gap-6 last:border-t last:border-border last:pt-3 last:text-base last:font-semibold"><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {quote.message && <div className="mt-8 text-sm"><h2 className="font-semibold">Request</h2><p className="mt-1 whitespace-pre-line break-words text-subtle">{quote.message}</p></div>}
      {quote.terms && <div className="mt-8 text-sm"><h2 className="font-semibold">Terms</h2><p className="mt-1 whitespace-pre-line break-words text-subtle">{quote.terms}</p></div>}
    </article>
  );
}
