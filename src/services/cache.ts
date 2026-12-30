import AsyncStorage from "@react-native-async-storage/async-storage";
import { isNumber, sampleKeys, type Sample } from "./history";

// Hourly slots keep 24 hours of five-second samples below Android's per-row read limit.
const hour = 3600000;
const keys = ["time", "historyId", ...sampleKeys] as const;

function slot(key: string, time: number) {
  return key + ":" + (Math.floor(time / hour) % 25);
}
export async function load(key: string) {
  const now = Date.now();
  const entries = await AsyncStorage.multiGet(
    Array.from({ length: 25 }, (_, i) => slot(key, now - (24 - i) * hour)),
  );
  const rows: Sample[] = [];
  for (const [, value] of entries) {
    if (!value) continue;
    const stored: unknown = JSON.parse(value);
    if (!Array.isArray(stored)) continue;
    for (const values of stored) {
      if (
        !Array.isArray(values) ||
        !isNumber(values[0]) ||
        values[0] <= now - 24 * hour ||
        values[0] > now
      )
        continue;
      const row: Sample = { time: values[0] };
      keys.forEach((k, i) => {
        const v: unknown = values[i];
        if (k === "fan" || k === "mist" || k === "sleep_mode") {
          if (typeof v === "boolean") row[k] = v;
        } else if (isNumber(v)) row[k] = v;
      });
      rows.push(row);
    }
  }
  return rows;
}
export function save(key: string, rows: Sample[], all: boolean) {
  const groups = new Map<string, unknown[][]>();
  const cutoff = Math.floor(Date.now() / hour) * hour - hour;
  for (const row of rows) {
    if (!all && row.time < cutoff) continue;
    const name = slot(key, row.time);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(keys.map((k) => row[k]));
  }
  if (groups.size)
    void AsyncStorage.multiSet(
      Array.from(groups, ([name, group]) => [name, JSON.stringify(group)]),
    ).catch(() => {});
}
