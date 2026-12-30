import { useEntrance } from "../components/useEntrance";
import {
  Animated,
  View,
  Text,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { ArrowUpRight } from "lucide-react-native";
import { router } from "expo-router";
import { AirReading } from "../components/AirReading";
import { CardMetric } from "../components/CardMetric";
import AnalyticsCharts from "../components/AnalyticsCharts";
import { devices, stateLabel } from "../components/devices";
import { useMonitor } from "../context/Monitor";
import { s, c } from "../theme";

export default function DashboardOverview() {
  const { data } = useMonitor();
  const entrance = useEntrance(520, 360);
  const wide = useWindowDimensions().width > 480;
  return (
    <Animated.View
      style={{
        opacity: entrance,
        transform: [
          {
            translateY: entrance.interpolate({
              inputRange: [0, 1],
              outputRange: [12, 0],
            }),
          },
        ],
      }}
    >
      <View style={{ gap: 14 }}>
        <AirReading />
        <AnalyticsCharts compact />
      </View>
      <Text style={[s.h2, { marginTop: 20, marginBottom: 11 }]}>
        Chỉ số môi trường
      </Text>
      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <CardMetric field="temperature" />
          <CardMetric field="humidity" />
        </View>
        <View style={{ flexDirection: "row", gap: 14 }}>
          <CardMetric field="pm25" />
          <CardMetric field="aqi" />
        </View>
      </View>
      <View
        style={[
          s.spread,
          { marginTop: 20, marginBottom: 5, columnGap: 6, rowGap: 0 },
        ]}
      >
        <Text style={s.h2}>Trạng thái thiết bị</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate("/settings")}
          style={({ pressed }) => [
            s.row,
            {
              minHeight: 44,
              borderRadius: 8,
              backgroundColor: pressed ? c.soft : undefined,
            },
          ]}
        >
          <Text style={{ color: c.accent, fontSize: 13, fontWeight: "600" }}>
            Điều khiển thiết bị
          </Text>
          <ArrowUpRight size={16} color={c.accent} />
        </Pressable>
      </View>
      <View
        style={{ gap: wide ? 12 : 7, flexDirection: wide ? "row" : "column" }}
      >
        {devices.map(([key, name, Icon]) => {
          const on = data?.[key];
          return (
            <View
              key={key}
              style={[
                s.row,
                s.card,
                { gap: 12, paddingHorizontal: 13, paddingVertical: 9 },
                wide && { flex: 1 },
              ]}
            >
              <View style={[s.square, { backgroundColor: c.gray }]}>
                <Icon size={20} color={c.accent} />
              </View>
              <Text style={s.body}>{name}</Text>
              <View
                style={{
                  marginLeft: "auto",
                  borderRadius: 99,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  backgroundColor: on ? c.soft : c.gray,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 18,
                    fontWeight: "700",
                    color: on ? c.accent : c.muted,
                  }}
                >
                  {stateLabel(on)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </Animated.View>
  );
}
