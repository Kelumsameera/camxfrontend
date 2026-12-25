import { sanitizeHtml } from "@/lib/sanitize";

// Text written in the admin area. It is cleaned by the API when saved and again here.
export default function Rich({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`rich ${className}`} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
