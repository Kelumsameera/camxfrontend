import { code128 } from "@/lib/barcode";

export default function Barcode({ value, height = 40, label = true, className = "" }: { value: string; height?: number; label?: boolean; className?: string }) {
  const widths = code128(value);
  if (!widths) return null;
  const total = widths.reduce((sum, width) => sum + width, 20); // Ten quiet modules on each side.
  const bars = widths.flatMap((width, index) => (index % 2 ? [] : [{ x: 10 + widths.slice(0, index).reduce((sum, item) => sum + item, 0), width }]));
  return <figure className={className}><svg viewBox={`0 0 ${total} ${height}`} preserveAspectRatio="none" role="img" aria-label={`Barcode ${value}`} shapeRendering="crispEdges" style={{ width: "100%", height, background: "#fff" }}>{bars.map((bar) => <rect key={bar.x} x={bar.x} y="0" width={bar.width} height={height} fill="#000" />)}</svg>{label && <figcaption className="text-center text-xs tracking-wider">{value}</figcaption>}</figure>;
}
