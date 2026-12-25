import { cookies, draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { apiUrl } from "@/lib/api";
import { safeNext } from "@/lib/session";

// The editor posts a short-lived pass from the API here. It only unlocks reading drafts.
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const token = String(form.get("token") || "");
  const valid = token && (await fetch(apiUrl("/api/content/preview"), { headers: { "x-preview-token": token }, cache: "no-store" }).then((response) => response.ok).catch(() => false));
  if (!valid) return new NextResponse("This preview has expired. Open it again from the admin area.", { status: 403 });
  (await draftMode()).enable();
  (await cookies()).set("camx_preview", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 3600 });
  return new NextResponse(null, { status: 303, headers: { Location: safeNext(String(form.get("path") || ""), "/") } });
}
