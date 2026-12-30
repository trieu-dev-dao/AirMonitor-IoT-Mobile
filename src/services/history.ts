export const fields = [
  ["eco2", "eCO₂", "ppm"],
  ["temperature", "Nhiệt độ", "°C"],
  ["humidity", "Độ ẩm", "%"],
  ["aqi", "AQI bụi ước tính", "/ 500"],
  ["tvoc", "TVOC", "ppb"],
  ["pm25", "Bụi PM2.5", "µg/m³"],
  ["pm10", "Bụi PM10", "µg/m³"],
  ["tvoc_ug_m3_est", "TVOC ước tính", "µg/m³"],
  ["ens160_aqi", "AQI ENS160", "/ 5"],
] as const;
export type Field = (typeof fields)[number][0];

export const HISTORY_WINDOW_MS = 86_400_000;
// The order is part of the on-device cache format.
export const sampleKeys = [
  ...fields.map(([key]) => key),
  "fan",
  "mist",
  "sleep_mode",
] as const;

export const fmt = (v: number | null | undefined) =>
  v != null && Number.isFinite(v)
    ? v.toLocaleString("vi-VN", { maximumFractionDigits: 1 })
    : "—";
export const clock = (t: number) =>
  new Date(t).toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  });
export function demoHistory(): Sample[] {
  const end = Date.now();

  return Array.from({ length: 289 }, (_, i) => {
    const time = end - (288 - i) * 300000;
    const hourVN = (new Date(time).getUTCHours() + 7) % 24;
    const wave = Math.sin(i * 0.11);
    const rise = Math.exp(-(((i % 90) - 50) ** 2) / 130);
    const eco2 = Math.round(
      638 + wave * 38 + rise * 155 + Math.sin(i * 1.7) * 12,
    );

    return {
      time,
      eco2,
      temperature: 25.4 + wave * 0.8,
      humidity: 58 + wave * 4,
      pm25: Math.round((18 + wave * 4 + rise * 12) * 10) / 10,
      pm10: Math.round((32 + wave * 6 + rise * 18) * 10) / 10,
      aqi: 36 + Math.round(wave * 5),
      tvoc: 92 + Math.round(wave * 20),
      tvoc_ug_m3_est: 174 + Math.round(wave * 36),
      ens160_aqi: 2,
      gas_status: "ok",
      gas_provisional: false,
      co2_quality_level:
        eco2 < 800 ? "Good" : eco2 <= 1200 ? "Moderate" : "Poor",
      fan: true,
      mist: false,
      sleep_mode: hourVN >= 23 || hourVN < 6,
    };
  });
}

export type Relay = "fan" | "mist";
export type Reading = Partial<
  Record<
    | Field
    | "pm25_avg"
    | "pm10_avg"
    | "aqi_pm25"
    | "aqi_pm10"
    | "gas_aqi_est"
    | "pm_window_minutes",
    number | null
  > &
    Record<
      Relay | "sleep_mode" | "gas_provisional" | "alarm_led_active",
      boolean | null
    > &
    Record<
      | "gas_status"
      | "co2_quality_level"
      | "fan_status"
      | "mist_status"
      | "aqi_level"
      | "aqi_basis",
      string | null
    >
>;
export type Sample = Reading & { time: number; historyId?: number };
export type Telemetry = Reading & Record<Relay, boolean>;
export const isNumber = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);
export function reading(p: Record<string, unknown>): Reading {
  const out: Reading = {};
  for (const k of [
    ...fields.map((f) => f[0]),
    "pm25_avg",
    "pm10_avg",
    "aqi_pm25",
    "aqi_pm10",
    "gas_aqi_est",
    "pm_window_minutes",
  ] as const)
    if (isNumber(p[k]) || p[k] === null) out[k] = p[k];
  for (const k of [
    "fan",
    "mist",
    "sleep_mode",
    "gas_provisional",
    "alarm_led_active",
  ] as const)
    if (typeof p[k] === "boolean" || p[k] === null) out[k] = p[k];
  for (const k of [
    "gas_status",
    "co2_quality_level",
    "fan_status",
    "mist_status",
    "aqi_level",
    "aqi_basis",
  ] as const)
    if (typeof p[k] === "string" || p[k] === null)
      out[k] = p[k]?.slice(0, 128) ?? null;
  return out;
}
