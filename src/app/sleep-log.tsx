import { View, Text, ScrollView } from "react-native";
import { Moon } from "lucide-react-native";
import { useMonitor } from "../context/Monitor";
import { fmt } from "../services/history";
import { sleepHours } from "../services/sleepHours";
import { c, s } from "../theme";

const columns = [
  "Giờ bắt đầu",
  "Số mẫu",
  "eCO₂ TB (ppm)",
  "TVOC TB (ppb)",
  "Mẫu eCO₂ ≥ 1.000 ppm",
];
const widths = [97, 70, 115, 116, 166];
const date = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
export default function SleepQualityLog() {
  const { rows } = useMonitor();
  const groups = sleepHours(rows);
  const table = [
    columns,
    ...groups.map((g) => [
      date.format(g.hour),
      g.count,
      g.eco2 === null ? "-" : fmt(g.eco2),
      g.tvoc === null ? "-" : fmt(g.tvoc),
      g.high,
    ]),
  ];
  return (
    <View style={[s.card, s.panel]}>
      <View style={[s.row, { gap: 7, marginBottom: 5 }]}>
        <Moon size={15} color={c.muted} />
        <Text style={s.small}>MÔI TRƯỜNG KHI NGỦ</Text>
      </View>
      <Text style={s.h2}>Không khí theo giờ</Text>
      <Text style={s.p}>
        Bảng gộp các mẫu theo giờ khi ESP32 bật chế độ ngủ. Lịch ngủ từ 23:00
        đến 06:00 theo giờ Việt Nam.
      </Text>
      <View
        style={[s.card, { marginTop: 16, borderRadius: 9, overflow: "hidden" }]}
      >
        <ScrollView horizontal nestedScrollEnabled>
          <View>
            {table.map((row, i) => (
              <View
                key={i}
                style={{
                  flexDirection: "row",
                  backgroundColor: i ? c.surface : "#eff5ef",
                  borderColor: c.line,
                  borderBottomWidth: i === table.length - 1 ? 0 : 1,
                }}
              >
                {row.map((value, j) => (
                  <Text
                    key={j}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      s.body,
                      {
                        paddingVertical: 12,
                        paddingLeft: 12,
                        paddingRight: 5,
                        width: widths[j],
                        fontVariant: ["tabular-nums"],
                      },
                      !i && {
                        fontWeight: "700",
                        fontSize: 13,
                        lineHeight: 19.5,
                        color: c.muted,
                      },
                    ]}
                  >
                    {value}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
      {!groups.length && (
        <View style={s.empty}>
          <Text style={[s.p, { marginTop: 0, textAlign: "center" }]}>
            Chưa ghi nhận mẫu nào trong chế độ ngủ.
          </Text>
        </View>
      )}
    </View>
  );
}
