"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import { Truck, CheckCircle2, ArrowLeft, CreditCard, Landmark } from "lucide-react";

import { normalizeApiBase } from "@/lib/api";
import { assertSupportedPaymentMethod, type PaymentMethod } from "@/lib/payments";
import { checkoutHeaders, clearCheckoutAttempt } from "@/lib/checkout";

const API = normalizeApiBase(process.env.NEXT_PUBLIC_API_BASE);

type BankAccount = { bankName: string; accountName: string; accountNumber: string; branch: string };

type CartItem = {
  _id: string;
  productId?: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
};

// ======================================
// COMPONENT
// ======================================

export default function CheckoutPage() {
  const router = useRouter();

  // ======================================
  // STATES
  // ======================================
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderProcessing, setOrderProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // FORM
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("Colombo");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [bankTransferReference, setBankTransferReference] = useState("");
  const [bankTransferDate, setBankTransferDate] = useState("");
  const [bankTransferAmount, setBankTransferAmount] = useState("");
  const [bankTransferProofName, setBankTransferProofName] = useState("");
  const [bankAccount, setBankAccount] = useState<BankAccount | null>(null);
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${API}/api/orders/bank-transfer/config`, { signal: controller.signal })
      .then(({ data }) => setBankAccount(data.enabled ? data.account : null))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // ======================================
  // DISTRICTS
  // ======================================
  const districts = ["Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle", "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa", "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla", "Monaragala", "Ratnapura", "Kegalle"];

  // ======================================
  // LOAD DATA
  // ======================================
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const storedCart = localStorage.getItem("CAMX_CART");
        if (storedCart && storedCart !== "undefined") {
          const parsedCart = JSON.parse(storedCart);
          setCartItems(parsedCart);
        }

        const storedUser = localStorage.getItem("CAMX_USER");
        if (storedUser && storedUser !== "undefined") {
          const user = JSON.parse(storedUser);
          setName(user?.name || "");
          setEmail(user?.email || "");
          setPhone(user?.phone || "");
        }
      } catch (error) {
        console.error("Checkout initialization error:", error);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  // ======================================
  // TOTALS
  // ======================================
  const [quote, setQuote] = useState<{ subtotal: number; shipping: number; total: number; items: { productId: string; unitPrice: number }[] } | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const quoteKey = JSON.stringify({ items: cartItems.map(item => ({ productId: item.productId || item._id, quantity: item.quantity })), district });
  const [quoteRefresh, setQuoteRefresh] = useState(0);
  const [quotedKey, setQuotedKey] = useState("");
  useEffect(() => {
    if (!cartItems.length) return;
    const controller = new AbortController();
    axios.post(`${API}/api/orders/quote`, JSON.parse(quoteKey), { signal: controller.signal })
      .then(({ data }) => { setQuote(data); setQuotedKey(quoteKey); setQuoteError(""); })
      .catch(error => { if (!axios.isCancel(error)) { setQuote(null); setQuotedKey(quoteKey); setQuoteError(error.response?.data?.message || "Unable to verify current prices and delivery charges."); } });
    return () => controller.abort();
  }, [quoteKey, cartItems.length, quoteRefresh]);
  const quoteReady = Boolean(quote) && quotedKey === quoteKey;
  const subtotal = quote?.subtotal || 0;
  const shipping = quote?.shipping || 0;
  const total = quote?.total || 0;
  const itemPrice = (item: CartItem) => quote?.items.find(line => line.productId === (item.productId || item._id))?.unitPrice ?? item.price;

  const safePaymentMethod = assertSupportedPaymentMethod(paymentMethod);

  const paymentOptions = [
    { value: "COD" as const, label: "Cash on Delivery", desc: "Pay when your order arrives", icon: <Truck size={18} /> },
    { value: "BANK_TRANSFER" as const, label: "Bank Transfer", desc: "Manual bank transfer pending verification", icon: <Landmark size={18} /> },
  ];

  // ======================================
  // PLACE ORDER
  // ======================================
  const handlePlaceOrder = async () => {
    if (cartItems.length === 0 || submitting.current || !quoteReady) return;
    submitting.current = true;
    let completed = false;

    setOrderProcessing(true);
    setErrorMessage("");

    try {
      if (paymentMethod === "BANK_TRANSFER") {
        if (!bankAccount) throw new Error("Bank transfer is currently unavailable. Please choose Cash on Delivery.");
        if (!bankTransferReference.trim() || !bankTransferDate || !bankTransferAmount.trim()) {
          throw new Error("Please provide the bank transfer reference number, transfer date, and transfer amount.");
        }

        const transferAmount = Number(bankTransferAmount);
        if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
          throw new Error("Transfer amount must be a valid positive number.");
        }
      }

      const orderPayload = {
        name,
        email,
        phone,
        address,
        city,
        district,
        notes,
        paymentMethod: safePaymentMethod,
        paymentStatus: paymentMethod === "BANK_TRANSFER" ? "pending_verification" : "pending",
        subtotal,
        shipping,
        expectedTotal: total,
        paymentDetails:
          paymentMethod === "BANK_TRANSFER"
            ? {
                transferReference: bankTransferReference,
                transferDate: bankTransferDate,
                transferredAmount: Number(bankTransferAmount),
                proofName: bankTransferProofName || null,
                proofSubmitted: Boolean(bankTransferProofName),
              }
            : null,
        items: cartItems.map((item) => ({
          productId: item.productId || item._id,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          image: item.image,
        })),
      };

      const headers = await checkoutHeaders("customer", orderPayload);

      await axios.post(`${API}/api/orders/checkout`, orderPayload, { headers });
      clearCheckoutAttempt("customer");

      localStorage.removeItem("CAMX_CART");
      window.dispatchEvent(new Event("storage"));
      setOrderSuccess(true);
      completed = true;
      setOrderProcessing(false);
    } catch (error) {
      console.error("Order submission error:", error);
      if (axios.isAxiosError(error)) {
        setErrorMessage(error.response?.data?.message || "Failed to place order.");
      } else {
        setErrorMessage(error instanceof Error ? error.message : "Unexpected error occurred.");
      }
      setOrderProcessing(false);
    } finally { if (!completed) submitting.current = false; }
  };

  // ======================================
  // LOADING
  // ======================================
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 rounded-full border-4 border-secondary border-t-transparent animate-spin" />
      </main>
    );
  }

  // ======================================
  // SUCCESS
  // ======================================
  if (orderSuccess) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white dark:bg-card border border-border rounded-3xl p-10 text-center shadow-xl">
          <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={42} className="text-green-500" />
          </div>
          <h1 className="text-3xl font-black text-neutral-900 dark:text-white">Order Successful</h1>
          <p className="mt-4 text-neutral-500 dark:text-gray-400">{paymentMethod === "BANK_TRANSFER" ? "Your order has been placed. Bank transfer payment is pending verification by our team." : "Your order has been placed successfully and will be paid for on delivery."}</p>

          <button onClick={() => router.push("/")} className="mt-8 w-full h-12 rounded-xl bg-secondary text-white font-bold hover:opacity-90 transition">
            Continue Shopping
          </button>
        </div>
      </main>
    );
  }

  // ======================================
  // MAIN UI
  // ======================================
  return (
    <>
      <main className="min-h-screen bg-neutral-50 dark:bg-background text-neutral-900 dark:text-white pt-28 pb-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          {/* HEADER */}
          <div className="mb-10">
            <Link href="/cart" className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-500 dark:text-gray-400 hover:text-secondary transition mb-4">
              <ArrowLeft size={16} />
              Back to Cart
            </Link>
            <h1 className="text-4xl font-black tracking-tight">Secure Checkout</h1>
          </div>

          {/* EMPTY */}
          {cartItems.length === 0 ? (
            <div className="bg-white dark:bg-card border border-border rounded-3xl p-10 text-center">
              <h2 className="text-2xl font-bold">Cart is Empty</h2>
              <Link href="/products" className="mt-6 inline-flex px-6 py-3 rounded-xl bg-secondary text-white font-bold">
                Browse Products
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowConfirmModal(true);
              }}
              className="grid lg:grid-cols-5 gap-8"
            >
              {/* LEFT */}
              <div className="lg:col-span-3 space-y-6">
                {/* SHIPPING */}
                <div className="bg-white dark:bg-card border border-border rounded-3xl p-8">
                  <h2 className="text-2xl font-black flex items-center gap-3 mb-6">
                    <Truck size={22} className="text-secondary" />
                    Shipping Details
                  </h2>
                  <div className="space-y-4">
                    <input type="text" required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                    <input type="tel" required placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                    <input type="email" required placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                    <input type="text" required placeholder="Street Address" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                    <div className="grid sm:grid-cols-2 gap-4">
                      <input type="text" required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                      <select value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary">
                        {districts.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea placeholder="Additional Notes (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full min-h-28 rounded-xl border border-border bg-transparent px-4 py-4 outline-none focus:border-secondary resize-none" />
                  </div>
                </div>

                <div className="bg-white dark:bg-card border border-border rounded-3xl p-8">
                  <h2 className="text-2xl font-black flex items-center gap-3 mb-6">
                    <CreditCard size={22} className="text-secondary" />
                    Payment Method
                  </h2>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {paymentOptions.map((option) => (
                      <button key={option.value} type="button" disabled={option.value === "BANK_TRANSFER" && !bankAccount} onClick={() => setPaymentMethod(option.value)} className={`flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition disabled:opacity-50 disabled:cursor-not-allowed ${paymentMethod === option.value ? "border-secondary bg-secondary/5" : "border-border hover:border-neutral-300"}`}>
                        <span className={paymentMethod === option.value ? "text-secondary" : "text-neutral-400"}>{option.icon}</span>
                        <span className="font-bold text-sm">{option.label}</span>
                        <span className="text-xs text-neutral-500">{option.desc}</span>
                      </button>
                    ))}
                  </div>

                  {!bankAccount && <p className="mt-3 text-sm text-neutral-500">Bank Transfer is currently unavailable. Cash on Delivery is available.</p>}
                  {paymentMethod === "BANK_TRANSFER" && bankAccount && (
                    <div className="mt-5 rounded-2xl border border-border bg-neutral-50 dark:bg-white/5 p-4 text-sm space-y-3">
                      <p className="font-bold">Bank Transfer Details</p>
                      <p>Bank: {bankAccount.bankName}</p>
                      <p>Account Name: {bankAccount.accountName}</p>
                      <p>Account Number: {bankAccount.accountNumber}</p>
                      <p>Branch: {bankAccount.branch}</p>

                      <div className="grid gap-3 pt-2">
                        <input type="text" required value={bankTransferReference} onChange={(e) => setBankTransferReference(e.target.value)} placeholder="Transfer reference number" className="w-full h-11 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                        <div className="grid sm:grid-cols-2 gap-3">
                          <input type="date" required value={bankTransferDate} onChange={(e) => setBankTransferDate(e.target.value)} className="w-full h-11 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                          <input type="number" min="0" step="0.01" required value={bankTransferAmount} onChange={(e) => setBankTransferAmount(e.target.value)} placeholder="Transferred amount" className="w-full h-11 rounded-xl border border-border bg-transparent px-4 outline-none focus:border-secondary" />
                        </div>
                        <label className="block text-xs text-neutral-500">
                          Optional payment slip file name (file contents are not uploaded)
                          <input type="file" className="mt-2 block w-full text-sm text-neutral-500 file:mr-4 file:rounded-xl file:border-0 file:bg-secondary/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-secondary" onChange={(e) => setBankTransferProofName(e.target.files?.[0]?.name || "")} />
                        </label>
                      </div>

                      <p className="text-xs text-neutral-500">The submitted amount is not treated as proof of payment. The transfer will remain pending verification until an authorized admin confirms it.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT */}
              <div className="lg:col-span-2">
                <div className="sticky top-28 bg-white dark:bg-card border border-border rounded-3xl p-8">
                  <h2 className="text-2xl font-black mb-6">Order Summary</h2>
                  <div className="space-y-5">
                    {cartItems.map((item) => (
                      <div key={item._id} className="flex min-w-0 items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-white border border-border shrink-0">
                            <Image src={item.image || "/placeholder.jpg"} alt={item.name} fill sizes="64px" className="object-contain" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold line-clamp-1">{item.name}</p>
                            <p className="text-sm text-neutral-500">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <p className="shrink-0 whitespace-nowrap text-sm font-black">LKR {(itemPrice(item) * item.quantity).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>

                  {/* TOTALS */}
                  <div className="mt-8 pt-6 border-t border-border space-y-4">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>LKR {subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>LKR {shipping.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xl font-black pt-4 border-t border-border">
                      <span>Total</span>
                      <span className="text-secondary">LKR {total.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* ERROR */}
                  {quoteError && <p role="alert" className="mt-4 text-sm text-red-500">{quoteError}</p>}
                  <button type="button" onClick={() => { setQuotedKey(""); setQuoteError(""); setQuoteRefresh(value => value + 1); }} className="mt-3 text-sm underline">Refresh prices and delivery</button>
                  {!quoteReady && !quoteError && <p className="mt-4 text-sm">Checking prices and delivery charges...</p>}
                  {errorMessage && <div className="mt-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-semibold">{errorMessage}</div>}

                  <button type="submit" disabled={orderProcessing || !quoteReady} className="mt-8 w-full h-14 rounded-2xl bg-secondary text-white font-black hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:hover:scale-100">
                    {orderProcessing ? "Placing Order..." : `Place Order - LKR ${total.toLocaleString()}`}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* ====================================== */}
      {/* CONFIRM MODAL */}
      {/* ====================================== */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white dark:bg-neutral-900 rounded-3xl border border-border shadow-2xl">
            {/* HEADER */}
            <div className="px-6 py-5 border-b border-border">
              <h2 className="text-2xl font-black text-neutral-900 dark:text-white">Confirm Your Order</h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">Please review your order details before placing the order.</p>
            </div>

            {/* BODY */}
            <div className="p-6 space-y-5">
              {/* CUSTOMER */}
              <div className="space-y-2">
                <h3 className="font-black text-lg">Customer Details</h3>
                <div className="text-sm space-y-1 text-neutral-600 dark:text-neutral-300">
                  <p>
                    <span className="font-bold">Name:</span> {name}
                  </p>
                  <p>
                    <span className="font-bold">Phone:</span> {phone}
                  </p>
                  <p>
                    <span className="font-bold">Email:</span> {email}
                  </p>
                  <p>
                    <span className="font-bold">Address:</span> {address}
                  </p>
                  <p>
                    <span className="font-bold">City:</span> {city}
                  </p>
                  <p>
                    <span className="font-bold">District:</span> {district}
                  </p>
                  <p>
                    <span className="font-bold">Payment:</span> {paymentMethod === "BANK_TRANSFER" ? "Bank Transfer (pending verification)" : "Cash on Delivery"}
                  </p>
                </div>
              </div>

              {/* ORDER */}
              <div className="space-y-2 border-t border-border pt-5">
                <h3 className="font-black text-lg">Order Summary</h3>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {cartItems.map((item) => (
                    <div key={item._id} className="flex justify-between text-sm">
                      <span>
                        {item.name} x{item.quantity}
                      </span>
                      <span className="font-bold">LKR {(itemPrice(item) * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border pt-4 flex justify-between text-lg font-black">
                  <span>Total</span>
                  <span className="text-secondary">LKR {total.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="p-6 border-t border-border flex gap-4">
              {/* CANCEL */}
              <button type="button" onClick={() => setShowConfirmModal(false)} className="flex-1 h-12 rounded-2xl border border-border bg-neutral-100 dark:bg-white/5 font-bold hover:bg-neutral-200 dark:hover:bg-white/10 transition">
                Cancel
              </button>
              {/* CONFIRM */}
              <button
                type="button"
                onClick={async () => {
                  setShowConfirmModal(false);
                  await handlePlaceOrder();
                }}
                disabled={orderProcessing || !quoteReady}
                className="flex-1 h-12 rounded-2xl bg-secondary text-white font-black hover:opacity-90 transition disabled:opacity-50"
              >
                {orderProcessing ? "Processing..." : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
