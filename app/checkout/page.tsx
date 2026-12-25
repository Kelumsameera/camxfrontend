"use client";

import axios from "axios";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import AddressFields, { type AddressValues } from "../components/AddressFields";
import CouponField from "../components/CouponField";
import EmptyState from "../components/EmptyState";
import OrderDetails from "../components/OrderDetails";
import Totals from "../components/Totals";
import { attribution, track, trackPurchase } from "@/lib/analytics";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { isSignedIn, useUser } from "@/lib/auth";
import { cartLines, lineKey, setCart, useCart, useHydrated } from "@/lib/bag";
import { startCardPayment } from "@/lib/cardPayment";
import { checkoutHeaders, clearCheckoutAttempt } from "@/lib/checkout";
import { errorMessage } from "@/lib/errors";
import type { Order } from "@/lib/orders";
import { availableMethods, type PaymentMethod } from "@/lib/payments";
import { useQuote } from "@/lib/quote";
import type { Address, Profile } from "@/lib/session";
import { formatPrice } from "@/lib/shop";
import { useStoredText } from "@/lib/storedText";

type BankAccount = { bankName: string; accountName: string; accountNumber: string; branch: string };

const pick = ({ name, phone, address, city, district }: Address): AddressValues => ({ name, phone, address, city, district });
const today = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); // Sri Lanka time

export default function CheckoutPage() {
  const cart = useCart();
  const hydrated = useHydrated();
  const user = useUser();
  const [values, setValues] = useState<AddressValues>({ name: "", phone: "", address: "", city: "", district: "Colombo" });
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState<Address[]>([]);
  const [saveAddress, setSaveAddress] = useState(false);
  const [coupon, setCoupon] = useStoredText("CAMX_COUPON");
  const [bank, setBank] = useState<BankAccount | null>(null);
  const [card, setCard] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("COD");
  const [transfer, setTransfer] = useState({ reference: "", date: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<Order | null>(null);
  const submitting = useRef(false);
  const started = useRef(false);
  const { quote, error: quoteError, ready, refresh } = useQuote(cart, values.district, coupon);

  useEffect(() => {
    const controller = new AbortController();
    const get = <T,>(path: string, headers = {}) => axios.get<T>(apiUrl(path), { signal: controller.signal, headers });
    get<{ enabled: boolean; account: BankAccount }>("/api/orders/bank-transfer/config").then(({ data }) => setBank(data.enabled ? data.account : null)).catch(() => {});
    get<{ payhere: boolean }>("/api/payments/methods").then(({ data }) => setCard(data.payhere)).catch(() => {});
    if (isSignedIn()) get<Profile>("/api/users/profile", buildApiHeaders()).then(({ data }) => {
      const address = data.addresses.find((item) => item.isDefault);
      setSaved(data.addresses);
      setEmail((current) => current || data.email);
      // Never overwrite what the shopper has already typed.
      setValues((current) => (current.name || current.phone || current.address ? current : address ? pick(address) : { ...current, name: `${data.firstName} ${data.lastName}`.trim(), phone: data.phone }));
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => { if (cart.length && !started.current) { started.current = true; track("begin_checkout", cart); } }, [cart]);

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || !quote || !ready) return;
    submitting.current = true;
    setBusy(true); setError("");
    try {
      const payload = {
        ...values, email, notes, items: cartLines(cart), paymentMethod: method, expectedTotal: quote.total, attribution: attribution(), ...(quote.couponCode ? { couponCode: quote.couponCode } : {}),
        ...(method === "BANK_TRANSFER" ? { paymentDetails: { transferReference: transfer.reference, transferDate: transfer.date, transferredAmount: quote.total } } : {}),
      };
      const { data } = await axios.post<{ order: Order }>(apiUrl("/api/orders/checkout"), payload, { headers: await checkoutHeaders("customer", payload) });
      clearCheckoutAttempt("customer");
      if (method !== "CARD") trackPurchase(data.order); // Card orders are reported once PayHere has confirmed the payment.
      if (saveAddress && user) await axios.post(apiUrl("/api/users/addresses"), values, { headers: buildApiHeaders() }).catch(() => {});
      setPlaced(data.order);
      setCart([]);
      setCoupon("");
      window.scrollTo(0, 0);
      if (method === "CARD") await startCardPayment(data.order.orderId, email);
    } catch (problem) {
      setError(errorMessage(problem, "Your order could not be placed. Please try again."));
      if (axios.isAxiosError(problem) && [400, 409].includes(problem.response?.status || 0)) refresh();
    } finally { submitting.current = false; setBusy(false); }
  }

  if (placed) return (
    <main className="page">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <CircleCheck aria-hidden size={44} className="text-emerald-600" />
        <h1 className="title mt-4">{placed.paymentMethod === "CARD" ? "Order placed, payment next" : "Thank you, your order is placed"}</h1>
        <p className="mt-3 text-lg text-subtle">Your order number is <strong className="select-all break-all text-foreground">{placed.orderId}</strong>. {placed.paymentMethod === "COD" ? "Please keep the total ready in cash for the courier." : placed.paymentMethod === "CARD" ? "We are taking you to PayHere to pay." : "We will confirm it once we see your transfer."}</p>
        {error && <p role="alert" className="mt-4 text-red-700 dark:text-red-400">{error}</p>}
        <div className="my-8 flex flex-wrap gap-3 print:hidden">{user ? <Link href={`/orders/${encodeURIComponent(placed.orderId)}`} className="btn btn-primary">View order</Link> : <Link href={`/track-order?order=${encodeURIComponent(placed.orderId)}`} className="btn btn-primary">Track this order</Link>}<button type="button" onClick={() => window.print()} className="btn btn-outline">Print</button><Link href="/products" className="btn btn-outline">Continue shopping</Link></div>
        <OrderDetails order={placed} />
      </div>
    </main>
  );

  if (!hydrated) return <main className="page"><div role="status" aria-label="Loading checkout" className="shell"><div className="h-96 animate-pulse rounded-3xl bg-muted" /></div></main>;
  if (!cart.length) return <main className="page"><div className="shell"><h1 className="title mb-8">Checkout</h1><EmptyState title="Your cart is empty" text="Add something to your cart before checking out." href="/products" action="Browse products" /></div></main>;

  const unitPrice = (productId?: string, sku?: string) => quote?.items.find((line) => line.productId === productId && (line.variantSku || "") === (sku || ""))?.unitPrice;
  const selected = saved.find((item) => JSON.stringify(pick(item)) === JSON.stringify(values));
  const heading = "mb-5 text-xl font-semibold";

  return (
    <main className="page">
      <form onSubmit={placeOrder} className="shell">
        <h1 className="title">Checkout</h1>
        {!user && <p className="mt-3 text-subtle">Checking out as a guest. <Link href="/login?next=/checkout" className="link">Sign in</Link> to use saved addresses and see your order history.</p>}
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
          <div className="space-y-10">
            <section>
              <h2 className={heading}>Delivery</h2>
              {saved.length > 0 && <label className="field-label mb-4">Saved addresses<select value={selected?._id || ""} onChange={(event) => { const address = saved.find((item) => item._id === event.target.value); setValues(address ? pick(address) : { ...values, address: "", city: "" }); }} className="field mt-1.5"><option value="">Use a different address</option>{saved.map((item) => <option key={item._id} value={item._id}>{item.label}: {item.address}, {item.city}</option>)}</select></label>}
              <AddressFields values={values} onChange={setValues} />
              <label className="field-label mt-4">Email<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field mt-1.5" /></label>
              <label className="field-label mt-4">Delivery notes (optional)<textarea maxLength={500} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} className="field mt-1.5 min-h-20" /></label>
              {user && !selected && <label className="mt-3 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} className="size-4 accent-secondary" />Save this address to my account</label>}
            </section>
            <fieldset>
              <legend className={heading}>Payment</legend>
              <div className="space-y-3">{availableMethods({ bankTransfer: Boolean(bank), card }).map((option) => <label key={option.value} className={`flex cursor-pointer gap-4 rounded-2xl border p-5 ${method === option.value ? "border-secondary bg-secondary/5" : "border-border"}`}><input type="radio" name="method" value={option.value} checked={method === option.value} onChange={() => setMethod(option.value)} className="mt-1 size-4 accent-secondary" /><span><span className="block font-medium">{option.label}</span><span className="text-sm text-subtle">{option.text}</span></span></label>)}</div>
              {method === "BANK_TRANSFER" && bank && (
                <div className="mt-4 rounded-2xl bg-muted p-5">
                  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm"><dt className="text-subtle">Bank</dt><dd>{bank.bankName}, {bank.branch}</dd><dt className="text-subtle">Name</dt><dd>{bank.accountName}</dd><dt className="text-subtle">Account</dt><dd className="select-all font-semibold">{bank.accountNumber}</dd><dt className="text-subtle">Amount</dt><dd className="font-semibold">{ready && quote ? formatPrice(quote.total) : "…"}</dd></dl>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="field-label">Transfer reference<input required minLength={3} maxLength={100} value={transfer.reference} onChange={(event) => setTransfer({ ...transfer, reference: event.target.value })} className="field mt-1.5" /></label><label className="field-label">Transfer date<input type="date" required max={today()} value={transfer.date} onChange={(event) => setTransfer({ ...transfer, date: event.target.value })} className="field mt-1.5" /></label></div>
                </div>
              )}
            </fieldset>
          </div>
          <section aria-label="Order summary" className="self-start rounded-2xl bg-muted p-6 lg:sticky lg:top-28">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Order summary</h2><Link href="/cart" className="link text-sm">Edit cart</Link></div>
            <ul className="mb-5 space-y-3 text-sm">{cart.map((item) => <li key={lineKey(item)} className="flex justify-between gap-4"><span>{item.name}{item.variantName && ` (${item.variantName})`} <span className="text-subtle">× {item.quantity}</span></span><span className="shrink-0">{formatPrice((unitPrice(item.productId || item._id, item.variantSku) ?? item.price) * item.quantity)}</span></li>)}</ul>
            <CouponField code={coupon} quote={ready ? quote : null} onChange={setCoupon} />
            <div aria-busy={!ready} className={`mt-5 border-t border-border pt-5 ${ready || quoteError ? "" : "opacity-60"}`}>{quoteError ? <div role="alert" className="text-sm"><p className="text-red-700 dark:text-red-400">{quoteError}</p><button type="button" onClick={refresh} className="link min-h-11">Check again</button></div> : quote ? <Totals subtotal={quote.subtotal} shipping={quote.shipping} discount={quote.discountGiven} total={quote.total} /> : <p className="text-sm">Checking current prices…</p>}</div>
            {error && <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">{error}</p>}
            <button disabled={busy || !ready} className="btn btn-primary mt-6 w-full">{busy ? "Placing order…" : method === "CARD" ? "Place order and pay" : "Place order"}</button>
            <p className="mt-4 text-sm text-subtle">By ordering you accept our <Link href="/terms-and-conditions" className="link">terms</Link> and <Link href="/refund-policy" className="link">refund policy</Link>.</p>
          </section>
        </div>
      </form>
    </main>
  );
}
