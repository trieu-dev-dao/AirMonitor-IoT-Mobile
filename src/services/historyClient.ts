import type { MqttClient } from "mqtt";
import { HISTORY_WINDOW_MS, reading, type Sample } from "./history";

type Stored = Sample & { historyId: number };
type Request = {
  client: string;
  requestId: string;
  from: number;
  until: number;
  after: number;
  snapshot?: number;
};
type Page = {
  requestId: string;
  snapshot: number;
  rows: Stored[];
  next: number | null;
};
export type OnPage = (rows: Stored[], eligible: Set<Sample>) => void;

export function historyClient(
  client: MqttClient,
  root: string,
  onPage: OnPage,
  capture: () => Set<Sample>,
  random: () => string,
) {
  const id = client.options.clientId!;
  const reply = root + "/history/reply/" + id,
    topic = root + "/history/request/" + id;
  let request: Request | undefined,
    eligible: Set<Sample> | undefined,
    timer: ReturnType<typeof setTimeout> | undefined;
  let pages: Stored[] = [];
  const seen = new Set<number>();
  function stop() {
    clearTimeout(timer);
    request = undefined;
    eligible = undefined;
    pages = [];
    seen.clear();
  }
  function send() {
    if (!request || !client.connected) return;
    clearTimeout(timer);
    timer = setTimeout(start, 30000);
    client.publish(topic, JSON.stringify(request), { qos: 0, retain: false });
  }
  function start() {
    stop();
    const until = Date.now();
    request = {
      client: id,
      requestId: random(),
      from: until - HISTORY_WINDOW_MS,
      until,
      after: 0,
    };
    send();
  }
  function receive(name: string, bytes: Uint8Array) {
    if (
      !request ||
      (name !== topic && name !== reply) ||
      bytes.length > (name === topic ? 2048 : 1048576)
    )
      return;
    let page: Page;
    try {
      page = JSON.parse(bytes.toString());
    } catch {
      return;
    }
    if (page?.requestId !== request.requestId) return;
    if (name === topic) {
      if (!eligible && "after" in page && page.after === 0)
        eligible = capture();
      return;
    }
    const { rows, next, snapshot } = page;
    if (
      !Array.isArray(rows) ||
      rows.length > 64 ||
      !Number.isSafeInteger(snapshot) ||
      snapshot < 0 ||
      (request.snapshot !== undefined && request.snapshot !== snapshot) ||
      !rows.every(
        (r) =>
          r &&
          Number.isSafeInteger(r.historyId) &&
          r.historyId > 0 &&
          r.historyId <= snapshot &&
          !seen.has(r.historyId) &&
          Number.isFinite(r.time) &&
          r.time >= request!.from &&
          r.time <= request!.until,
      ) ||
      (next !== null && (!rows.length || next !== rows.at(-1)?.historyId))
    )
      return;
    for (const r of rows) {
      seen.add(r.historyId);
      pages.push({
        ...reading({ ...r }),
        historyId: r.historyId,
        time: r.time,
      });
    }
    if (next === null) {
      onPage(pages, eligible ?? capture());
      stop();
    } else {
      request = { ...request, after: next, snapshot };
      send();
    }
  }
  return { start, stop, receive, topics: [reply, topic] };
}
