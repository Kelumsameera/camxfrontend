import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { apiUrl } from "@/lib/api";

// Called after publishing, so visitors see the change at once instead of after the normal minute.
export async function POST(request: NextRequest) {
  const token = request.headers.get("x-preview-token") || "";
  const valid = token && (await fetch(apiUrl("/api/content/preview"), { headers: { "x-preview-token": token }, cache: "no-store" }).then((response) => response.ok).catch(() => false));
  if (!valid) return NextResponse.json({ success: false }, { status: 403 });
  revalidateTag("content", { expire: 0 });
  return NextResponse.json({ success: true });
}
