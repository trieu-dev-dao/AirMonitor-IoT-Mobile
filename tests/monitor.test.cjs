const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const packet = require("mqtt-packet");
const { EventEmitter } = require("node:events");
const { randomUUID } = require("node:crypto");

// Run the actual MQTT.js React Native entry without a network or Node globals.
const sockets = [];
class Socket extends EventEmitter {
  constructor(url, protocols) {
    super();
    assert.equal(url, "wss://mock.invalid:8084/mqtt");
    assert.equal(protocols[0], "mqtt");
    sockets.push(this);
    this.readyState = 0;
    this.parser = packet.parser();
    this.sent = [];
    this.parser.on("packet", (p) => this.sent.push(p));
  }
  addEventListener(...args) {
    this.on(...args);
  }
  send(chunk) {
    this.parser.parse(Buffer.from(chunk));
  }
  open() {
    this.readyState = 1;
    this.emit("open");
  }
  close() {
    if (this.readyState !== 3) {
      this.readyState = 3;
      this.emit("close", {});
    }
  }
  receive(p) {
    const data = Uint8Array.from(packet.generate(p)).buffer;
    this.emit("message", { data });
  }
  publish(topic, payload, retain = false) {
    this.receive({
      cmd: "publish",
      qos: 0,
      topic,
      payload: JSON.stringify(payload),
      retain,
    });
  }
}
const globals = {
  console,
  navigator: { product: "ReactNative" },
  WebSocket: Socket,
  ArrayBuffer,
  Uint8Array,
  TextEncoder,
  TextDecoder,
  AbortController,
  AbortSignal,
  URL,
  URLSearchParams,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
};
globals.window = globals.global = globals;
const source = fs.readFileSync(require.resolve("mqtt/dist/mqtt.esm"), "utf8");
vm.runInNewContext(source.replace("export default", "global.mqtt="), globals);
const native = globals.mqtt;

const path = require("node:path");
const modules = new Map();
function load(name) {
  if (name === "@react-native-async-storage/async-storage") return storage;
  if (name === "mqtt") return native;
  if (name === "expo-crypto")
    return { getRandomValues: (a) => crypto.getRandomValues(a) };
  if (modules.has(name)) return modules.get(name);
  const file = path.resolve("src/services", name + ".ts");
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  new Function("require", "exports", js)(load, exports);
  modules.set(name, exports);
  return exports;
}
const { openDevice, fresh, valid } = load("mqttService");
const { demoHistory, fmt, clock } = load("history");
const { sleepHours } = load("sleepHours");
const { mergeHistory } = load("mergeHistory");
const { chart } = load("chart");
test("Vietnamese formatting, demo, missing readings, gaps and reconciliation", () => {
  const rows = demoHistory();
  assert.equal(rows.length, 289);
  assert.equal(fmt(rows.at(-1).temperature), "25,6");
  assert.equal(fmt(1234.56), "1.234,6");
  assert.equal(clock(Date.UTC(2026, 1, 1, 16)), "23:00");
  assert.equal(fmt(null), "—");
  assert.equal(chart(rows, "eco2", 6, rows.at(-1).time).paths[0].length, 73);
  assert.equal(
    chart(
      [
        { time: 0, eco2: 2 },
        { time: 300002, eco2: 3 },
      ],
      "eco2",
      1,
      350000,
    ).paths.length,
    2,
  );
  const dense = Array.from({ length: 1800 }, (_, time) => ({
    time,
    eco2: time,
  }));
  const points = chart(dense, "eco2", 1, 1799).paths[0];
  assert.equal(points.length, 451);
  assert.equal(points.at(-1).x, 1);
  const a = { time: 1000, eco2: 1000, sleep_mode: true },
    b = { ...a, time: 1500 };
  const stored = { ...b, historyId: 7 };
  assert.deepEqual(mergeHistory([a, b], [stored, stored], 2000, new Set([a])), [
    b,
    stored,
  ]);
  assert.deepEqual(
    sleepHours([
      a,
      { time: 1200, sleep_mode: true, tvoc: 3 },
      { time: 1000, eco2: 5000 },
    ]),
    [{ hour: 0, count: 2, high: 1, eco2: 1000, tvoc: 3 }],
  );
  assert.equal(fresh(1, 20000), true);
  assert.equal(fresh(1, 20001), false);
  assert.equal(fresh(0, 10), false);
});
const wait = () => new Promise((resolve) => setTimeout(resolve, 25));
async function handshake(socket) {
  async function waitForPacket(cmd) {
    for (let i = 0; i < 80; i++) {
      if (socket.sent.some((p) => p.cmd === cmd)) return;
      await wait();
    }
    assert.fail("Timed out waiting for " + cmd);
  }
  socket.open();
  await waitForPacket("connect");
  const hello = socket.sent[0];
  assert.equal(hello?.cmd, "connect");
  assert.equal(hello.protocolVersion, 4);
  assert.match(hello.clientId, /^mqttjs_[a-f0-9]{32}$/);
  socket.receive({ cmd: "connack", returnCode: 0, sessionPresent: false });
  await waitForPacket("subscribe");
  const subs = socket.sent.filter((p) => p.cmd === "subscribe");
  assert.equal(subs.length, 1);
  const { messageId, subscriptions } = subs[0];
  assert.equal(new Set(subscriptions.map((p) => p.topic)).size, 4);
  assert.ok(subscriptions.every((p) => p.qos === 0));
  socket.receive({ cmd: "suback", messageId, granted: [0, 0, 0, 0] });
  await waitForPacket("publish");
  return hello.clientId;
}
test(
  "MQTT 3.1.1, history pages, relay confirmation and reconnect without replay",
  { timeout: 26000 },
  async (t) => {
    const opts = {
      url: "wss://mock.invalid:8084/mqtt",
      chip: "000000000001",
      username: randomUUID(),
      password: randomUUID(),
    };
    assert.ok(!valid({ ...opts, url: "ws://mock.invalid:8084/mqtt" }));
    const notices = [],
      pages = [],
      packets = [];
    const events = {
      status() {},
      capture: () => new Set(),
      notice: (...v) => notices.push(v),
      page: (r) => pages.push(r),
      packet: (...v) => packets.push(v),
    };
    const device = openDevice(opts, events);
    t.after(() => device.stop());
    const root = "dtgsoft/hvac/" + opts.chip;
    const s = sockets[0];
    const id = await handshake(s);
    const request = s.sent.at(-1);
    assert.equal(request.topic, root + "/history/request/" + id);
    assert.equal(request.qos, 0);
    const q = JSON.parse(request.payload);
    assert.equal(q.client, id);
    assert.equal(q.until - q.from, 86400000);
    const reply = root + "/history/reply/" + id;
    s.publish(request.topic, q);
    const page = {
      requestId: q.requestId,
      snapshot: 2,
      rows: [{ time: q.until - 5, historyId: 1 }],
      next: 1,
    };
    s.publish(reply, { ...page, requestId: "other" });
    s.publish(reply + "x", page);
    await wait();
    assert.equal(s.sent.at(-1), request);
    s.publish(reply, page);
    await wait();
    assert.equal(JSON.parse(s.sent.at(-1).payload).after, 1);
    s.publish(reply, page);
    s.publish(reply, {
      ...page,
      next: null,
      rows: [{ time: q.until, historyId: 2 }],
    });
    await wait();
    assert.deepEqual(
      pages[0].map((r) => r.historyId),
      [1, 2],
    );
    const state = { fan: false, mist: false };
    s.publish(root + "/state", state, true);
    s.publish(root + "/telemetry", state, true);
    s.publish(root + "/telemetry", { ...state, demo: true });
    await wait();
    device.send("fan", true);
    assert.equal(notices.length, 0);
    assert.equal(packets.length, 2);
    s.publish(root + "/telemetry", state);
    await wait();
    for (const key of ["fan", "mist"])
      for (const value of [true, false]) {
        device.send(key, value);
        device.send(key, value);
        await wait();
        const command = s.sent.at(-1);
        assert.equal(command.topic, root + "/command");
        assert.equal(
          command.payload.toString(),
          key + (value ? "_on" : "_off"),
        );
        assert.equal(command.qos, 1);
        assert.equal(command.retain, false);
        state[key] = value;
        s.receive({ cmd: "puback", messageId: command.messageId });
        s.publish(root + "/state", state);
        await wait();
        assert.equal(notices.at(-1)[1], true);
        s.publish(root + "/telemetry", state);
        await wait();
        assert.equal(notices.at(-1)[1], false);
      }
    device.send("fan", true);
    await wait();
    assert.equal(s.sent.filter((p) => p.topic === root + "/command").length, 5);
    s.close();
    await wait();
    device.send("mist", true);
    await new Promise((resolve) => setTimeout(resolve, 4100));
    assert.equal(sockets.length, 2);
    assert.equal(await handshake(sockets[1]), id);
    assert.ok(!sockets[1].sent.some((p) => p.topic === root + "/command"));
    device.stop();
    device.start();
    device.start();
    assert.equal(sockets.length, 3);
    assert.equal(await handshake(sockets[2]), id);
    device.stop();
    const other = openDevice(opts, events);
    t.after(() => other.stop());
    const last = sockets[3];
    assert.notEqual(await handshake(last), id);
    last.publish(root + "/telemetry", state);
    await wait();
    const before = Date.now();
    other.send("fan", true);
    await new Promise((resolve) => setTimeout(resolve, 12100));
    assert.deepEqual(notices.at(-1), [
      "Hết thời gian chờ ESP32 xác nhận.",
      false,
    ]);
    const count = last.sent.length;
    t.mock.method(Date, "now", () => before + 21000);
    other.send("mist", true);
    await wait();
    assert.equal(last.sent.length, count);
  },
);

const memory = new Map();
const storage = {
  async multiGet(keys) {
    return keys.map((k) => [k, memory.get(k)]);
  },
  async multiSet(entries) {
    for (const [k, v] of entries) memory.set(k, v);
  },
};
test("hourly cache round trip, age filter and device isolation", async () => {
  const cache = load("cache");
  const end = Date.now() - 1;
  const samples = Array.from({ length: 17281 }, (_, i) => ({
    time: end - (17280 - i) * 5000,
    historyId: i + 1,
    eco2: i,
    fan: true,
    mist: false,
    sleep_mode: false,
  }));
  cache.save("a", samples, true);
  assert.ok([...memory.values()].every((v) => v.length < 2000000));
  assert.deepEqual(await cache.load("a"), samples.slice(1));
  assert.deepEqual(await cache.load("b"), []);
});
