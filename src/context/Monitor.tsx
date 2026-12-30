import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import {
  demoHistory,
  HISTORY_WINDOW_MS,
  type Sample,
  type Reading,
  type Relay,
} from "../services/history";
import { mergeHistory } from "../services/mergeHistory";
import {
  connected,
  openDevice,
  TELEMETRY_TIMEOUT_MS,
  type Options,
} from "../services/mqttService";
import { load, save } from "../services/cache";

function useSession() {
  const [rows, setRows] = useState(demoHistory);
  const [data, setData] = useState<Reading | undefined>(() => rows.at(-1));
  const [demo, setDemo] = useState(true);
  const [status, setStatus] = useState("");
  const [live, setLive] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const session = useRef<ReturnType<typeof openDevice> | null>(null);
  const history = useRef<Sample[]>([]);
  const key = useRef("");
  const generation = useRef(0);
  const stale = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flush = useCallback(() => {
    if (key.current) save(key.current, history.current, true);
  }, []);
  const close = useCallback(() => {
    generation.current++;
    clearTimeout(stale.current);
    session.current?.stop();
    session.current = null;
    flush();
    key.current = "";
  }, [flush]);
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") session.current?.start();
      else if (state === "background") {
        session.current?.stop();
        setStatus("Mất kết nối");
        setLive(false);
        flush();
      }
    });
    return () => {
      listener.remove();
      close();
    };
  }, [close, flush]);
  function reset() {
    close();
    setLive(false);
    setPending(false);
    setNotice("");
  }
  async function connect(options: Options) {
    reset();
    const id = generation.current;
    setDemo(false);
    setStatus("Đang kết nối");
    setData(undefined);
    setRows([]);
    const cache = "airroom:v1:" + options.url + "/" + options.chip;
    const initial = await load(cache).catch(() => []);
    if (id !== generation.current) return;
    key.current = cache;
    history.current = initial;
    setRows(initial);
    let saved = 0;
    try {
      const device = openDevice(options, {
        status(value) {
          setStatus(value);
          if (value !== connected) setLive(false);
        },
        notice(message, busy) {
          setPending(busy);
          setNotice(message);
        },
        capture: () => new Set(history.current),
        page(page, eligible) {
          history.current = mergeHistory(
            history.current,
            page,
            Date.now(),
            eligible,
          );
          setRows(history.current);
          flush();
        },
        packet(packet, fresh, state) {
          if (!fresh) {
            if (state) setData((previous) => ({ ...previous, ...packet }));
            else if (!history.current.length) setData(packet);
            return;
          }
          clearTimeout(stale.current);
          setLive(true);
          stale.current = setTimeout(() => setLive(false), TELEMETRY_TIMEOUT_MS);
          const time = Date.now();
          setData(packet);
          history.current = [
            ...history.current.filter((r) => r.time >= time - HISTORY_WINDOW_MS),
            { ...packet, time },
          ];
          setRows(history.current);
          if (time - saved > 30000) {
            save(cache, history.current, false);
            saved = time;
          }
        },
      });
      session.current = device;
      if (AppState.currentState === "background") device.stop();
    } catch {
      setStatus("Địa chỉ kết nối không hợp lệ");
    }
  }
  function disconnect() {
    reset();
    const samples = demoHistory();
    setRows(samples);
    setData(samples.at(-1));
    setDemo(true);
  }
  const canControl = !demo && live && status === connected;

  function send(relay: Relay, value: boolean) {
    if (canControl) session.current?.send(relay, value);
  }
  return {
    rows,
    data,
    demo,
    status,
    live: canControl,
    notice,
    pending,
    connect,
    disconnect,
    send,
  };
}
const Context = createContext<ReturnType<typeof useSession> | null>(null);
export function MonitorProvider({ children }: { children: ReactNode }) {
  const session = useSession();
  return <Context.Provider value={session}>{children}</Context.Provider>;
}
export function useMonitor() {
  const monitor = useContext(Context);
  if (!monitor) throw new Error("Thiếu phiên kết nối");
  return monitor;
}
