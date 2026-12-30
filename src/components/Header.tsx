import { useEntrance } from "./useEntrance";
import {
  Animated,
  Text,
  View,
  useWindowDimensions,
  Pressable,
} from "react-native";
import { router, usePathname } from "expo-router";
import {
  ChartNoAxesCombined,
  LayoutDashboard,
  Moon,
  RadioTower,
  SlidersHorizontal,
  Wind,
} from "lucide-react-native";
import { useMonitor } from "../context/Monitor";
import { c, s } from "../theme";
import { connected } from "../services/mqttService";

const links = [
  ["/", "Tổng quan", "Chất lượng không khí", LayoutDashboard],
  ["/analytics", "Phân tích", "Phân tích cảm biến", ChartNoAxesCombined],
  ["/sleep-log", "Nhật ký ngủ", "Nhật ký giấc ngủ", Moon],
  ["/settings", "Thiết bị", "Thiết bị & kết nối", SlidersHorizontal],
] as const;
function StatusBadge() {
  const { demo, live, status } = useMonitor();
  return (
    <View
      style={[
        s.row,
        {
          minHeight: 34,
          borderWidth: 1,
          borderRadius: 99,
          paddingHorizontal: 11,
          paddingVertical: 5,
          borderColor: live ? "#c6e5d4" : "#e4dbbf",
          backgroundColor: live ? c.soft : "#fff9ea",
        },
      ]}
    >
      <View style={[s.dot, !live && { backgroundColor: "#a46c22" }]} />
      <Text
        accessibilityLiveRegion="polite"
        style={[
          s.mono,
          { fontSize: 12, lineHeight: 18, color: live ? c.accent : "#644814" },
        ]}
      >
        {demo
          ? "Dữ liệu mẫu"
          : status === connected
            ? live
              ? "ESP32 đang gửi dữ liệu"
              : "Đã kết nối · Chờ dữ liệu"
            : status}
      </Text>
    </View>
  );
}
export function Navbar({ gutter }: { gutter: number }) {
  const path = usePathname(),
    { width } = useWindowDimensions();
  const narrow = width <= 480;
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderBottomColor: c.line,
        borderBottomWidth: 1,
        paddingHorizontal: gutter,
        paddingTop: 9,
        paddingBottom: 5,
        gap: 5,
      }}
    >
      <View style={s.spread}>
        <View style={s.row}>
          <View
            style={[
              s.square,
              {
                backgroundColor: "#15372a",
                height: 36,
                width: 36,
                borderRadius: 10,
              },
            ]}
          >
            <Wind size={21} color={c.mint} />
          </View>
          <Text
            style={{
              fontSize: narrow ? 19 : 21,
              fontWeight: "700",
              color: c.ink,
              letterSpacing: -1.14,
            }}
          >
            AirMonitor
          </Text>
        </View>
        <View style={s.row}>
          <RadioTower size={16} color={c.muted} />
          <Text style={[s.mono, { fontSize: 12 }]}>ESP32</Text>
        </View>
      </View>
      <View style={[s.row, { gap: 4 }]}>
        {links.map(([href, name, , Icon]) => {
          const active = path === href,
            color = active ? c.accent : c.muted;
          return (
            <Pressable
              key={href}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) router.navigate(href);
              }}
              style={({ pressed }) => [
                s.row,
                {
                  flex: 1,
                  minHeight: 44,
                  justifyContent: "center",
                  borderRadius: 8,
                  backgroundColor: active || pressed ? c.soft : c.surface,
                },
              ]}
            >
              {!narrow && <Icon size={17} color={color} />}
              <Text style={{ fontWeight: "600", fontSize: 12, color }}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
export function Header() {
  const path = usePathname(),
    wide = useWindowDimensions().width > 480;
  const title = useEntrance(700, 80, path === "/");
  const badge = useEntrance(520, 300, path === "/");
  return (
    <View
      style={[s.spread, { gap: wide ? 12 : 8, marginBottom: wide ? 23 : 14 }]}
    >
      <Animated.Text
        accessibilityRole="header"
        style={[
          s.h1,
          {
            minWidth:
              path === "/" ? 262 : path === "/analytics" ? 228 : undefined,
            opacity: title,
            transform: [
              {
                translateY: title.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10.15, 0],
                }),
              },
            ],
          },
        ]}
      >
        {links.find(([href]) => href === path)?.[2]}
      </Animated.Text>
      <Animated.View
        style={{
          opacity: badge,
          transform: [
            {
              translateY: badge.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
          ],
        }}
      >
        <StatusBadge />
      </Animated.View>
    </View>
  );
}
