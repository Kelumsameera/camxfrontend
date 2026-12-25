export type PaymentMethod = "COD" | "BANK_TRANSFER" | "CARD";

// The server decides again at checkout; this only controls what is offered.
export function availableMethods({ bankTransfer, card }: { bankTransfer: boolean; card: boolean }): { value: PaymentMethod; label: string; text: string }[] {
  return [
    { value: "COD", label: "Cash on delivery", text: "Pay in cash when your order arrives." },
    ...(bankTransfer ? [{ value: "BANK_TRANSFER" as const, label: "Bank transfer", text: "Transfer the total first, then enter the reference below." }] : []),
    ...(card ? [{ value: "CARD" as const, label: "Card or online banking", text: "Pay securely on PayHere after placing the order." }] : []),
  ];
}
