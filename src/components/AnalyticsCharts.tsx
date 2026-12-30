import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { ChevronDown, Check } from "lucide-react-native";
import Svg, {
  Line,
  Polyline,
  Polygon,
  LinearGradient,
  Defs,
  Stop,
  Circle,
  G,
} from "react-native-svg";
import { fields, fmt, clock, type Field } from "../services/history";
import { chart } from "../services/chart";
import { useMonitor } from "../context/Monitor";
import { s, c } from "../theme";

function Select<T extends string | number>({
  label,
  items,
  value,
  change,
  width,
}: {
  label: string;
  items: readonly (readonly [T, string, ...string[]])[];
  value: T;
  change: (v: T) => void;
  width: number;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const name = items.find((i) => i[0] === value)?.[1];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label + ", " + name}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={[s.control, s.spread, { width, paddingRight: 3, gap: 0 }]}
      >
        <Text style={s.body}>{name}</Text>
        <ChevronDown size={15} color={c.ink} />
      </Pressable>
      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={close}
      >
        <Pressable
          accessibilityLabel="Đóng"
          onPress={close}
          style={{
            flex: 1,
            backgroundColor: "#0005",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={[
              s.card,
              { width: "80%", maxHeight: "80%", maxWidth: 360, padding: 8 },
            ]}
          >
            <ScrollView>
              {items.map(([key, text]) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: key === value }}
                  key={key}
                  onPress={() => {
                    change(key);
                    close();
                  }}
                  style={[
                    s.spread,
                    {
                      minHeight: 48,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      backgroundColor: key === value ? c.soft : c.surface,
                    },
                  ]}
                >
                  <Text style={s.body}>{text}</Text>
                  {key === value && <Check color={c.accent} size={18} />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
const ranges = [1, 6, 12, 24].map((h) => [h, h + " giờ qua"] as const);
const ticks = [0, 1, 2, 3];
export default function AnalyticsCharts({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { rows } = useMonitor();
  const [field, setField] = useState<Field>("eco2");
  const [hours, setHours] = useState(6);
  const [width, setWidth] = useState(0);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const screen = useWindowDimensions();
  const height = compact
    ? 120
    : Math.max(120, Math.min(250, screen.width * 0.19));
  const end = Math.max(now, rows.at(-1)?.time ?? 0);
  const { paths, min, max, start } = chart(rows, field, hours, end);
  const [, label, unit] = fields.find((f) => f[0] === field)!;
  const axis = [s.mono, { lineHeight: 13.2 }];
  return (
    <View style={[s.card, s.panel]}>
      <View style={s.spread}>
        <Text style={[s.h2, !compact && { minWidth: 187 }]}>
          {compact ? "Xu hướng eCO₂" : "Xu hướng theo thời gian"}
        </Text>
        <Select<number>
          label="Khoảng thời gian"
          items={ranges}
          width={109}
          value={hours}
          change={setHours}
        />
      </View>
      {!compact && (
        <View style={{ marginTop: 10 }}>
          <Select<Field>
            label="Chỉ số"
            items={fields}
            width={144}
            value={field}
            change={setField}
          />
        </View>
      )}
      <View style={[s.row, { marginTop: 11 }]}>
        <View style={s.dot} />
        <Text style={s.mono}>
          {label} ({unit})
        </Text>
      </View>
      {paths.length ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={"Biểu đồ " + label}
          style={{
            marginTop: 17,
            paddingRight: 16,
            flexDirection: "row",
            gap: 9,
          }}
        >
          <View
            style={{
              height: height + 13.2,
              marginTop: -6.6,
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            {ticks.map((i) => (
              <Text key={i} style={axis}>
                {fmt(max - ((max - min) * i) / 3)}
              </Text>
            ))}
          </View>
          <View
            style={{ flex: 1 }}
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          >
            <Svg width="100%" height={height} style={{ overflow: "visible" }}>
              <Defs>
                <LinearGradient id="area" x1="0%" x2="0%" y1="0%" y2="100%">
                  <Stop offset="0%" stopColor={c.plot} stopOpacity={0.2} />
                  <Stop offset="100%" stopColor={c.plot} stopOpacity={0.02} />
                </LinearGradient>
              </Defs>
              {ticks.map((i) => (
                <Line
                  key={i}
                  x1={0}
                  x2={width}
                  y1={(height * i) / 3}
                  y2={(height * i) / 3}
                  stroke={c.line}
                />
              ))}
              {width > 0 &&
                paths.map((p, i) => {
                  if (p.length === 1)
                    return (
                      <Circle
                        key={i}
                        cx={p[0].x * width}
                        cy={p[0].y * height}
                        r={3}
                        fill={c.plot}
                      />
                    );
                  const points = p
                    .map((v) => v.x * width + "," + v.y * height)
                    .join(" ");
                  return (
                    <G key={i}>
                      <Polygon
                        fill="url(#area)"
                        points={
                          p[0].x * width +
                          "," +
                          height +
                          " " +
                          points +
                          " " +
                          p[p.length - 1].x * width +
                          "," +
                          height
                        }
                      />
                      <Polyline
                        fill="none"
                        stroke={c.plot}
                        strokeWidth={2}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={points}
                      />
                    </G>
                  );
                })}
            </Svg>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginTop: 10,
                marginHorizontal: -16,
              }}
            >
              {[...ticks, 4].map((i) => (
                <Text key={i} style={axis}>
                  {clock(start + ((end - start) * i) / 4)}
                </Text>
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View style={s.empty}>
          <Text style={[s.p, { marginTop: 0 }]}>
            Chưa có mẫu hợp lệ trong khoảng này.
          </Text>
        </View>
      )}
    </View>
  );
}
