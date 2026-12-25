import type { ReactNode } from "react";

export default function AuthCard({ title, text, children, footer }: { title: string; text?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-muted px-4 py-14">
      <div className="panel w-full max-w-md p-6 sm:p-9">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {text && <p className="mt-2 text-subtle">{text}</p>}
        <div className="mt-7">{children}</div>
        {footer && <div className="mt-7 border-t border-border pt-5 text-center text-sm text-subtle">{footer}</div>}
      </div>
    </main>
  );
}
