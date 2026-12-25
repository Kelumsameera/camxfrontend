export type TicketType = "question" | "order" | "technical" | "return" | "warranty";
export type TicketStatus = "open" | "waiting" | "resolved" | "closed";
export type Stage = "requested" | "approved" | "received" | "supplier" | "done" | "rejected";
export type TicketFile = { id: string; name: string; type: string; size: number };
export type TicketMessage = { _id: string; from: "customer" | "staff"; author: string; internal?: boolean; body: string; at: string; files: TicketFile[] };
export type TicketSummary = {
  number: string; type: TicketType; status: TicketStatus; priority?: "normal" | "high"; assignedTo?: string | null; customer: { name: string; email: string; phone: string }; subject: string; orderId: string | null;
  item: { productId: string; variantSku: string; name: string; serial: string; quantity: number } | null; items?: { productId: string; name: string; quantity: number }[] | null; createdAt: string; lastMessageAt: string;
  claim: { rma: string | null; stage: Stage; reason?: string; resolution: string; warranty?: "valid" | "ended" | "unknown"; warrantyUntil?: string | null; replacement?: { serial?: string; location?: string } } | null;
};
export type Ticket = TicketSummary & { messages: TicketMessage[]; history?: { event: string; actorEmail: string; at: string }[]; key?: string };

export const TICKET_TYPES: Record<TicketType, string> = { question: "Question", order: "Order", technical: "Technical help", return: "Return", warranty: "Warranty claim" };
export type SavedReply = { title: string; body: string };
// "3 hours", "2 days": how long somebody has been waiting.
export function waitingFor(since: string, now = Date.now()): string {
  const hours = Math.max(0, Math.floor((now - new Date(since).getTime()) / 3600000));
  const [amount, unit] = hours < 24 ? [hours, "hour"] : [Math.floor(hours / 24), "day"];
  return hours < 1 ? "less than an hour" : `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}

type Tone = "good" | "warn" | "bad" | "plain";
// The same state reads differently for the two sides of the conversation.
export const STATUS_CUSTOMER: Record<TicketStatus, { label: string; tone: Tone }> = { open: { label: "We are on it", tone: "warn" }, waiting: { label: "Answered", tone: "good" }, resolved: { label: "Solved", tone: "plain" }, closed: { label: "Closed", tone: "plain" } };
export const STATUS_STAFF: Record<TicketStatus, { label: string; tone: Tone }> = { open: { label: "Needs an answer", tone: "warn" }, waiting: { label: "Waiting for customer", tone: "plain" }, resolved: { label: "Solved", tone: "good" }, closed: { label: "Closed", tone: "plain" } };
export const STAGES: Record<Stage, string> = { requested: "Being checked", approved: "Accepted, waiting for the item", received: "Item received", supplier: "At the supplier or service centre", done: "Finished", rejected: "Not accepted" };
export const REASONS: Record<string, string> = { defective: "It does not work", damaged: "It arrived damaged", wrong_item: "Wrong item sent", not_as_described: "Not as described", changed_mind: "Changed my mind", other: "Something else" };
export const RESOLUTIONS: Record<string, string> = { repaired: "Repaired", replaced: "Replaced", refunded: "Refunded", returned_unrepaired: "Sent back without repair" };

export const MAX_FILES = 5;
export const FILE_TYPES = "image/jpeg,image/png,image/webp,application/pdf";
export function fileProblem(files: { name: string; size: number; type: string }[]): string {
  if (files.length > MAX_FILES) return `Choose up to ${MAX_FILES} files.`;
  const large = files.find((file) => file.size > 5 * 1024 * 1024);
  if (large) return `${large.name} is larger than 5 MB.`;
  const wrong = files.find((file) => !FILE_TYPES.split(",").includes(file.type));
  return wrong ? `${wrong.name} is not a JPG, PNG, WebP or PDF file.` : "";
}
export const ticketPath = (number: string, key = "", rest = "") => `/api/support/tickets/${encodeURIComponent(number)}${rest}${key ? `?key=${encodeURIComponent(key)}` : ""}`;
