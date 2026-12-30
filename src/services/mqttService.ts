import mqtt, { type MqttClient } from "mqtt";
import { getRandomValues } from "expo-crypto";
import { historyClient, type OnPage } from "./historyClient";
import { reading, type Relay, type Sample, type Telemetry } from "./history";

export const defaults = {
  url: process.env.EXPO_PUBLIC_MQTT_BROKER_URL ?? "",
  chip: process.env.EXPO_PUBLIC_MQTT_CHIP_ID ?? "",
  username: "",
  password: "",
};
export type Options = typeof defaults;
export const valid = (o: Options) =>
  /^wss:\/\/[a-z0-9.-]+:8084\/mqtt$/i.test(o.url) &&
  /^[A-F0-9]{12}$/.test(o.chip) &&
  !!o.username &&
  !!o.password;
export const connected = "Đã kết nối";
export const TELEMETRY_TIMEOUT_MS = 20_000;

export const fresh = (last: number, now = Date.now()) =>
  last > 0 && now >= last && now - last < TELEMETRY_TIMEOUT_MS;

function random() {
  return Array.from(getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
type Events = {
  status: (value: string) => void;
  packet: (p: Telemetry, live: boolean, state: boolean) => void;
  page: OnPage;
  capture: () => Set<Sample>;
  notice: (message: string, pending: boolean) => void;
};
export function openDevice(options: Options, events: Events) {
  if (!valid(options)) throw new Error("Địa chỉ kết nối không hợp lệ");
  const { url, chip, username, password } = options;
  const clientId = "mqttjs_" + random();
  const root = "dtgsoft/hvac/" + chip;
  const telemetry = root + "/telemetry",
    state = root + "/state";
  let socket: MqttClient | undefined,
    history: ReturnType<typeof historyClient> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let pending:
    | { key: Relay; value: boolean; timer: ReturnType<typeof setTimeout> }
    | undefined;
  let last = 0,
    ready = false;
  function finish(message: string) {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending = undefined;
    events.notice(message, false);
  }
  function stop() {
    clearTimeout(retry);
    ready = false;
    last = 0;
    history?.stop();
    const client = socket;
    socket = undefined;
    client?.end(true);
    finish("Gửi lệnh thất bại.");
  }
  function start(initial = false) {
    if (socket) return;
    clearTimeout(retry);
    events.status(initial ? "Đang kết nối" : "Đang kết nối lại");
    // Discard MQTT.js's outgoing QoS 1 store on each close to prevent relay command replay.
    const client = (socket = mqtt.connect(url, {
      clientId,
      username,
      password,
      protocolVersion: 4,
      clean: true,
      reconnectPeriod: 0,
      resubscribe: false,
      connectTimeout: 10000,
      queueQoSZero: false,
      forceNativeWebSocket: true,
      timerVariant: "native",
    }));
    const sync = (history = historyClient(
      client,
      root,
      events.page,
      events.capture,
      random,
    ));
    client.on("error", () => {
      if (socket === client) events.status("Lỗi kết nối hoặc xác thực");
    });
    client.on("close", () => {
      if (socket !== client) return;
      stop();
      events.status("Mất kết nối");
      retry = setTimeout(start, 4000);
    });
    client.once("connect", () => {
      if (socket !== client) return;
      client.subscribe(
        [telemetry, state, ...sync.topics],
        { qos: 0 },
        (err, grants) => {
          if (socket !== client || !client.connected) return;
          ready =
            !err &&
            !!grants &&
            grants.length === 4 &&
            grants.slice(0, 2).every((g) => g.qos < 128);
          events.status(ready ? connected : "Thiếu quyền đọc topic");
          if (
            !err &&
            grants?.length === 4 &&
            grants.slice(2).every((g) => g.qos < 128)
          )
            sync.start();
        },
      );
    });
    client.on("message", (topic, bytes, meta) => {
      if (socket !== client) return;
      if (topic !== telemetry && topic !== state) {
        if (!meta.retain) sync.receive(topic, bytes);
        return;
      }
      if (bytes.length > 8192) return;
      let p;
      try {
        p = JSON.parse(bytes.toString());
      } catch {
        return;
      }
      if (
        p?.demo === true ||
        typeof p?.fan !== "boolean" ||
        typeof p.mist !== "boolean"
      )
        return;
      const live = topic === telemetry && !meta.retain;
      if (live) {
        last = Date.now();
        if (pending && p[pending.key] === pending.value)
          finish("ESP32 đã xác nhận trạng thái.");
      }
      events.packet(
        { ...reading(p), fan: p.fan, mist: p.mist },
        live,
        topic === state,
      );
    });
  }
  function send(key: Relay, value: boolean) {
    if (
      !socket?.connected ||
      !ready ||
      !fresh(last) ||
      pending ||
      !(key === "fan" || key === "mist")
    )
      return;
    const command = (pending = {
      key,
      value,
      timer: setTimeout(
        () => finish("Hết thời gian chờ ESP32 xác nhận."),
        12000,
      ),
    });
    events.notice("Đang chờ ESP32 xác nhận…", true);
    socket.publish(
      root + "/command",
      key + (value ? "_on" : "_off"),
      { qos: 1, retain: false },
      (err) => {
        if (err && command === pending) finish("Gửi lệnh thất bại.");
      },
    );
  }
  start(true);
  return { stop, start, send };
}
