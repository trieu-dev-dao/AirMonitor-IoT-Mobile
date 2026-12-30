import { type Field, type Sample, isNumber } from "./history";
export function chart(
  rows: Sample[],
  field: Field,
  hours: number,
  end: number,
) {
  const start = end - hours * 3600000;
  const raw = rows.filter(
    (r) => r.time >= start && r.time <= end && isNumber(r[field]),
  );
  const step = Math.max(1, Math.ceil(raw.length / 450));
  const series = raw.filter((_, i) => i % step === 0 || i === raw.length - 1);
  const vs = series.map((r) => r[field]!);
  const low = Math.min(...vs),
    high = Math.max(...vs),
    pad = Math.max(1, (high - low) * 0.18);
  const min = Math.max(0, low - pad),
    max = high + pad;
  const paths: { x: number; y: number }[][] = [];
  series.forEach((r, i) => {
    if (
      !i ||
      r.time - series[i - 1].time > Math.max(300001, (hours * 3600000) / 80)
    )
      paths.push([]);
    paths[paths.length - 1].push({
      x: (r.time - start) / (end - start),
      y: 1 - (vs[i] - min) / (max - min),
    });
  });
  return { paths, min, max, start };
}
