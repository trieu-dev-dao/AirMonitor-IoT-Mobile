import { useState } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { useEntrance } from "./useEntrance";
import Svg, {
  Defs,
  Stop,
  Rect,
  RadialGradient,
  Ellipse,
  LinearGradient,
} from "react-native-svg";
import { Wind, Clock3 } from "lucide-react-native";
import { useMonitor } from "../context/Monitor";
import { clock, fmt } from "../services/history";
import { c, s } from "../theme";
export function AirReading() {
  const { rows, data, demo } = useMonitor();
  const [width, setWidth] = useState(0);
  const motion = useEntrance(820);
  const quality = data?.gas_provisional
    ? "Cảm biến khí đang ổn định"
    : data?.co2_quality_level ||
      (demo ? "Dữ liệu mô phỏng" : "Chờ phân loại từ cảm biến");
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2)}
      style={[
        s.card,
        {
          minHeight: 208,
          padding: 19,
          borderColor: "#214b3d",
          backgroundColor: "#142f26",
          overflow: "hidden",
        },
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="glow" cx="100%" cy="78%" rx="92%" ry="72%">
              <Stop offset="0%" stopColor="#266b52" />
              <Stop offset="100%" stopColor="#266b52" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient
              id="light"
              gradientUnits="userSpaceOnUse"
              cx="80%"
              cy="60%"
              rx={209}
              ry={209}
            >
              <Stop offset="0%" stopColor="#3e9d79" stopOpacity={0.28} />
              <Stop offset="100%" stopColor="#3e9d79" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#glow)" />
          <Rect width="100%" height="100%" fill="url(#light)" />
        </Svg>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: motion,
            transform: [
              {
                translateX: motion.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                }),
              },
              { rotate: "-28deg" },
            ],
            left: "26%",
            right: "-35%",
            top: "-45%",
            bottom: "-55%",
          },
        ]}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient
              id="fade"
              gradientUnits="userSpaceOnUse"
              x1={width * 0.09}
              x2={width * 0.74}
              y1={165}
              y2={210}
            >
              <Stop offset="0%" stopColor="#adf7ce" stopOpacity={0} />
              <Stop offset="100%" stopColor="#adf7ce" stopOpacity={0.14} />
            </LinearGradient>
          </Defs>
          {Array.from({ length: 16 }, (_, i) => (
            <Ellipse
              key={i}
              cx="50%"
              cy="50%"
              rx={12 + 20 * i}
              ry={((12 + 20 * i) * 412) / Math.max(280, width * 1.09)}
              fill="none"
              stroke="url(#fade)"
              strokeWidth={1.3}
            />
          ))}
        </Svg>
      </Animated.View>
      <View style={[s.row, { gap: 10 }]}>
        <Wind size={19} color="#d5eddf" />
        <Text
          style={[
            s.h2,
            {
              fontSize: 15,
              letterSpacing: 0,
              lineHeight: 19.5,
              color: "#d5eddf",
            },
          ]}
        >
          Nồng độ eCO₂
        </Text>
      </View>
      <Text
        style={{
          marginTop: 13,
          marginBottom: 8,
          color: c.mint,
          fontWeight: "600",
          fontSize: 50,
          lineHeight: 54,
          letterSpacing: -3.25,
          includeFontPadding: false,
          fontVariant: ["tabular-nums"],
        }}
      >
        {fmt(data?.eco2)}{" "}
        <Text
          style={[
            s.mono,
            {
              fontSize: 13,
              color: "#d5eddf",
              fontWeight: "400",
              letterSpacing: 0,
            },
          ]}
        >
          ppm
        </Text>
      </Text>
      <View
        style={{ borderLeftWidth: 2, borderColor: "#86cfa7", paddingLeft: 9 }}
      >
        <Text style={{ color: "#f0fff6", fontSize: 13, lineHeight: 19.5 }}>
          {quality}
        </Text>
      </View>
      <View style={[s.row, { marginTop: 19 }]}>
        <Clock3 size={15} color="#d1e7d9" />
        <Text style={[s.mono, { color: "#d1e7d9" }]}>
          {rows.length
            ? "Mẫu gần nhất · " + clock(rows[rows.length - 1].time)
            : "Chờ dữ liệu từ ESP32"}
        </Text>
      </View>
    </View>
  );
}
