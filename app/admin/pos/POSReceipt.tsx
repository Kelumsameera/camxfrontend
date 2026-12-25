"use client";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  cartQuantity: number;
};

export type POSReceiptProps = {
  cart: CartItem[];
  subTotal: number;
  discountAmount: number;
  grandTotal: number;
  customerName: string;
  customerPhone?: string;
  paymentMethod: string;
  orderId: string | null;
  discountPercent?: number;
  createdAt?: string;
};

// ── Divider ────────────────────────────────────────────────────
function Divider({ style = "dashed", thick = false }: { style?: "dashed" | "solid"; thick?: boolean }) {
  return (
    <div
      style={{
        width: "100%",
        borderTopStyle: style,
        borderTopColor: "#333",
        borderTopWidth: thick ? 2 : 1,
        margin: "6px 0",
      }}
    />
  );
}

// ── Receipt Row ────────────────────────────────────────────────
function Row({ label, value, large = false }: { label: string; value: string; large?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 4,
        fontSize: large ? 13 : 10,
        fontWeight: large ? 900 : 800,
      }}
    >
      <span>{label}</span>
      <span style={{ textAlign: "right", maxWidth: "60%" }}>{value}</span>
    </div>
  );
}

// ── The actual printable receipt ───────────────────────────────
export default function POSReceipt({ cart, subTotal, discountAmount, grandTotal, customerName, customerPhone, paymentMethod, orderId, discountPercent, createdAt }: POSReceiptProps) {
  const now = createdAt ? new Date(createdAt) : new Date();
  const dateStr = now.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <div
      id="pos-receipt-content"
      style={{
        width: 302, // 80mm ≈ 302px at 96dpi
        fontFamily: "'Courier New', Courier, monospace",
        backgroundColor: "#fff",
        color: "#000",
        padding: "24px 16px",
        margin: "0 auto",
        fontSize: 10,
        lineHeight: 1.5,
      }}
    >
      {/* LOGO / STORE NAME */}
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 4, marginBottom: 4 }}>
          CAM<span style={{ color: "#1d4ed8" }}>X</span>
        </div>
        <div style={{ fontSize: 9, fontWeight: 800, color: "#333", lineHeight: 1.6 }}>
          <div>187/B/1 Colombo – Horana Road</div>
          <div>Bokundara, Piliyandala, Sri Lanka</div>
          <div>Tel: +94 72 240 0123</div>
          <div>info@camx.lk · www.camx.lk</div>
        </div>
      </div>

      <Divider style="dashed" />

      {/* RECEIPT TITLE */}
      <div style={{ textAlign: "center", fontSize: 11, fontWeight: 900, letterSpacing: 2, margin: "8px 0" }}>*** SALES RECEIPT ***</div>

      <Divider style="dashed" />

      {/* ORDER INFO */}
      <div style={{ margin: "8px 0" }}>
        <Row label="Order ID" value={orderId || "—"} />
        <Row label="Date" value={dateStr} />
        <Row label="Time" value={timeStr} />
        <Row label="Customer" value={customerName} />
        {customerPhone && <Row label="Phone" value={customerPhone} />}
        <Row label="Payment" value={paymentMethod} />
      </div>

      <Divider style="dashed" />

      {/* ITEMS HEADER */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 60px 60px",
          fontSize: 9,
          fontWeight: 900,
          textTransform: "uppercase",
          letterSpacing: 0.5,
          marginTop: 8,
          marginBottom: 4,
        }}
      >
        <span>ITEM</span>
        <span style={{ textAlign: "center" }}>Price</span>
        <span style={{ textAlign: "right" }}>AMOUNT</span>
      </div>

      <Divider style="dashed" />

      {/* ITEMS */}
      <div style={{ marginTop: 6 }}>
        {cart.map((item, i) => (
          <div key={item.productId} style={{ marginBottom: 6 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 60px 60px",
                fontSize: 10,
                fontWeight: 800,
                marginBottom: 2,
                alignItems: "start",
              }}
            >
              <span style={{ paddingRight: 4, lineHeight: 1.4 }}>{item.name}</span>
              <span style={{ textAlign: "center" }}>{item.price.toLocaleString()}</span>
              <span style={{ textAlign: "right" }}>{(item.price * item.cartQuantity).toLocaleString()}</span>
            </div>
            {/* Centered Price x Qty = Total */}
            <div style={{ textAlign: "center", fontSize: 9, color: "#666", fontWeight: 600 }}>
              Rs {item.price.toLocaleString()} x {item.cartQuantity} = Rs {(item.price * item.cartQuantity).toLocaleString()}
            </div>
            {i < cart.length - 1 && <div style={{ borderTop: "1px dotted #ccc", margin: "6px 0" }} />}
          </div>
        ))}
      </div>

      <Divider style="solid" />

      {/* TOTALS */}
      <div style={{ margin: "6px 0" }}>
        <Row label="Subtotal" value={`Rs ${subTotal.toLocaleString()}`} />
        {discountAmount > 0 && <Row label={`Discount${discountPercent ? ` (${discountPercent}%)` : ""}`} value={`- Rs ${discountAmount.toLocaleString()}`} />}
      </div>

      <Divider style="solid" thick />

      <div style={{ margin: "8px 0" }}>
        <Row label="GRAND TOTAL" value={`Rs ${grandTotal.toLocaleString()}`} large />
      </div>

      <Divider style="dashed" />

      {/* ITEM COUNT SUMMARY */}
      <div style={{ fontSize: 9, color: "#555", fontWeight: 700, margin: "10px 0", textAlign: "center" }}>{cart.reduce((s, i) => s + i.cartQuantity, 0)} item(s) purchased</div>

      <Divider style="dashed" />

      {/* FOOTER */}
      <div style={{ textAlign: "center", marginTop: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 1, marginBottom: 4 }}>★ THANK YOU! ★</div>
        <div style={{ fontSize: 9, color: "#555", fontWeight: 700, lineHeight: 1.7 }}>
          <div>Please retain this receipt for your records.</div>
          <div>Exchange within 7 days with receipt.</div>
          <div>No exchange on opened items.</div>
        </div>
        <div style={{ marginTop: 10, fontSize: 10, fontWeight: 800 }}>www.camx.lk</div>
        <div style={{ marginTop: 2, fontSize: 8, color: "#999", fontWeight: 600 }}>Powered by CAMX POS v1.0</div>
      </div>
    </div>
  );
}
