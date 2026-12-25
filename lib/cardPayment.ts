import axios from "axios";
import { apiUrl } from "./api";

// Sends the shopper to PayHere. Every amount and signature comes from the server.
export async function startCardPayment(orderId: string, email: string): Promise<void> {
  const { data } = await axios.post<{ action: string; fields: Record<string, string> }>(apiUrl("/api/payments/payhere/start"), { orderId, email });
  const form = document.createElement("form");
  form.method = "POST";
  form.action = data.action;
  for (const [name, value] of Object.entries(data.fields)) {
    const input = document.createElement("input");
    input.type = "hidden"; input.name = name; input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}
