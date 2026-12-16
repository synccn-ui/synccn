import { CandlestickChart, type Candle } from "@/registry/ui/candlestick-chart";

// Deterministic sample data: a gentle random walk.
const data: Candle[] = [];
let price = 142;
for (let i = 0; i < 40; i++) {
  const r = (k: number) => {
    const a = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return a - Math.floor(a);
  };
  const open = price;
  const close = +(open + (r(1) - 0.47) * 6).toFixed(2);
  const high = +(Math.max(open, close) + r(2) * 3).toFixed(2);
  const low = +(Math.min(open, close) - r(3) * 3).toFixed(2);
  data.push({ label: new Date(2026, 9, 1 + i).toLocaleDateString("en-US", { month: "short", day: "numeric" }), open, high, low, close, volume: Math.round(20000 + r(4) * 60000) });
  price = close;
}

export default function CandlestickChartDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-3">
      <div className="flex items-baseline gap-2">
        <p className="text-lg font-semibold">EXMPL</p>
        <p className="text-sm text-muted-foreground">Example data, not a real stock</p>
      </div>
      <CandlestickChart data={data} format={(v) => `$${v.toFixed(2)}`} />
    </div>
  );
}
