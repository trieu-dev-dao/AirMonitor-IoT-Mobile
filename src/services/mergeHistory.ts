import { HISTORY_WINDOW_MS, sampleKeys, type Sample } from "./history";

const signature = (row: Sample) =>
  JSON.stringify(sampleKeys.map((key) => row[key] ?? null));

// Reconcile independently timestamped local receipts one-for-one with stored samples.
export function mergeHistory(
  local: Sample[],
  stored: (Sample & { historyId: number })[],
  now = Date.now(),
  eligible = new Set(local),
) {
  const cutoff = now - HISTORY_WINDOW_MS;
  const afterMarker = [];
  const ids = new Map<number, Sample>();
  const pending = new Map<string, Sample[]>();
  for (const row of local) {
    if (row.time < cutoff) continue;
    if (row.historyId != null) ids.set(row.historyId, row);
    else if (!eligible.has(row)) afterMarker.push(row);
    else {
      const key = signature(row);
      if (!pending.has(key)) pending.set(key, []);
      pending.get(key)!.push(row);
    }
  }
  for (const row of stored) {
    if (row.time < cutoff || ids.has(row.historyId)) continue;
    const candidates = pending.get(signature(row));
    if (candidates?.length) {
      let nearest = -1,
        distance = 2500;
      for (let i = 0; i < candidates.length; i++) {
        const delta = Math.abs(candidates[i].time - row.time);
        if (delta < distance) {
          nearest = i;
          distance = delta;
        }
      }
      if (nearest >= 0) candidates.splice(nearest, 1);
    }
    ids.set(row.historyId, row);
  }
  return [
    ...afterMarker,
    ...ids.values(),
    ...Array.from(pending.values()).flat(),
  ].sort((a, b) => a.time - b.time);
}
