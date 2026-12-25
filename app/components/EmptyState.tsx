import Link from "next/link";

export default function EmptyState({ title, text, href, action }: { title: string; text: string; href?: string; action?: string }) {
  return (
    <div className="rounded-3xl bg-muted px-6 py-16 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-subtle">{text}</p>
      {href && action && <Link href={href} className="btn btn-primary mt-6">{action}</Link>}
    </div>
  );
}
