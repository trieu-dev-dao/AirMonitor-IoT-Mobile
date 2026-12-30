import { Text, View } from "react-native";
import { Activity, Droplets, Thermometer, Wind } from "lucide-react-native";
import Svg, { Polyline } from "react-native-svg";
import { useMonitor } from "../context/Monitor";
import { fields, fmt, isNumber } from "../services/history";
import { s, c } from "../theme";
const icons = {
  temperature: [Thermometer, "#a14b22", "#fbefe4"],
  humidity: [Droplets, "#216b95", "#e8f3f9"],
  pm25: [Wind, "#217556", "#e5f4e9"],
  aqi: [Activity, "#217556", "#e5f4e9"],
} as const;
export function CardMetric({ field }: { field: keyof typeof icons }) {
  const { data, rows } = useMonitor();
  const [, label, unit] = fields.find((f) => f[0] === field)!;
  const [Icon, color, backgroundColor] = icons[field];
  const values = rows
    .slice(-32)
    .map((r) => r[field])
    .filter(isNumber);
  const min = Math.min(...values),
    max = Math.max(...values);
  const points = values
    .map(
      (v, i) =>
        (200 * i) / Math.max(1, values.length - 1) +
        "," +
        (22 - (18 * (v - min)) / (max - min || 1)),
    )
    .join(" ");
  return (
    <View
      style={[
        s.card,
        { flex: 1, paddingTop: 15, paddingHorizontal: 12, paddingBottom: 11 },
      ]}
    >
      <View style={s.row}>
        <View style={[s.square, { backgroundColor }]}>
          <Icon size={18} color={color} />
        </View>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 13,
            lineHeight: 19.5,
            fontWeight: "600",
            color: c.muted,
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          fontWeight: "600",
          fontVariant: ["tabular-nums"],
          color: c.ink,
          fontSize: 27,
          lineHeight: 29.16,
          letterSpacing: -1.755,
          marginTop: 9,
          marginBottom: 6,
          includeFontPadding: false,
        }}
      >
        {fmt(data?.[field])}{" "}
        <Text
          style={[
            s.mono,
            { fontSize: 12, fontWeight: "400", letterSpacing: 0 },
          ]}
        >
          {unit}
        </Text>
      </Text>
      <Svg
        width="100%"
        height={23}
        viewBox="0 0 200 25"
        preserveAspectRatio="none"
      >
        {values.length > 1 && (
          <Polyline
            points={points}
            stroke={color}
            strokeWidth={2}
            fill="none"
          />
        )}
      </Svg>
    </View>
  );
}
