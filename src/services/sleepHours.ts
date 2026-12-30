import { isNumber, type Sample } from "./history";
export function sleepHours(rows: Sample[]) {
  const hours = new Map<
    number,
    {
      hour: number;
      count: number;
      eco2Sum: number;
      eco2Count: number;
      tvocSum: number;
      tvocCount: number;
      high: number;
    }
  >();
  for (const row of rows) {
    if (row.sleep_mode !== true) continue;
    const hour = Math.floor(row.time / 3600000) * 3600000;
    const g = hours.get(hour) ?? {
      hour,
      count: 0,
      eco2Sum: 0,
      eco2Count: 0,
      tvocSum: 0,
      tvocCount: 0,
      high: 0,
    };
    g.count++;
    if (isNumber(row.eco2)) {
      g.eco2Sum += row.eco2;
      g.eco2Count++;
      if (row.eco2 >= 1000) g.high++;
    }
    if (isNumber(row.tvoc)) {
      g.tvocSum += row.tvoc;
      g.tvocCount++;
    }
    hours.set(hour, g);
  }
  return [...hours.values()]
    .sort((a, b) => b.hour - a.hour)
    .map((g) => ({
      hour: g.hour,
      count: g.count,
      high: g.high,
      eco2: g.eco2Count ? g.eco2Sum / g.eco2Count : null,
      tvoc: g.tvocCount ? g.tvocSum / g.tvocCount : null,
    }));
}
