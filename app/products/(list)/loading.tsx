export default function Loading() {
  return (
    <main className="page">
      <div role="status" aria-label="Loading products" className="shell animate-pulse motion-reduce:animate-none">
        <div className="h-10 w-56 rounded-lg bg-muted" />
        <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index}><div className="aspect-square rounded-2xl bg-muted" /><div className="mt-4 h-4 w-4/5 rounded bg-muted" /><div className="mt-3 h-4 w-1/3 rounded bg-muted" /></div>)}</div>
      </div>
    </main>
  );
}
