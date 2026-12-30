import { useState } from "react";
import { Text, View, Pressable, TextInput, Keyboard } from "react-native";
import { useMonitor } from "../context/Monitor";
import { devices, stateLabel } from "../components/devices";
import { fields, fmt } from "../services/history";
import { defaults, valid } from "../services/mqttService";
import { c, s } from "../theme";

const inputs = [
  ["url", "Địa chỉ WSS"],
  ["chip", "Chip ID"],
  ["username", "Tên đăng nhập MQTT"],
  ["password", "Mật khẩu MQTT"],
] as const;
function Button({
  title,
  press,
  disabled = false,
  secondary = false,
  label = title,
}: {
  title: string;
  press: () => void;
  disabled?: boolean;
  secondary?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => ({
        minHeight: 44,
        justifyContent: "center",
        borderRadius: 8,
        paddingHorizontal: 13,
        paddingVertical: 8,
        backgroundColor: disabled
          ? "#e5ebe7"
          : secondary
            ? c.soft
            : pressed
              ? "#104630"
              : c.accent,
        transform: [{ translateY: pressed ? 1 : 0 }],
      })}
    >
      <Text
        style={[
          s.body,
          {
            fontWeight: "700",
            color: disabled ? "#56675e" : secondary ? c.accent : c.surface,
          },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}
function Heading({ label, title }: { label: string; title: string }) {
  return (
    <>
      <Text style={[s.small, { marginBottom: 5 }]}>{label}</Text>
      <Text style={s.h2}>{title}</Text>
    </>
  );
}
export default function DeviceControl() {
  const {
    data,
    demo,
    live,
    status,
    pending,
    notice,
    connect,
    disconnect,
    send,
  } = useMonitor();
  const [form, setForm] = useState(defaults);
  const [error, setError] = useState("");
  const [focus, setFocus] = useState("");
  function submit() {
    const options = {
      ...form,
      url: form.url.trim(),
      chip: form.chip.trim().toUpperCase(),
    };
    if (!valid(options)) {
      setError(
        !/^([0-9A-F]{12})$/.test(options.chip)
          ? "Chip ID phải gồm 12 ký tự thập lục phân."
          : !options.username || !options.password
            ? "Nhập tên đăng nhập và mật khẩu MQTT."
            : "Địa chỉ phải có dạng wss://máy-chủ:8084/mqtt.",
      );
      return;
    }
    Keyboard.dismiss();
    setError("");
    void connect(options);
  }
  const diagnostics = [
    ...fields
      .slice(7)
      .map(([k, name, unit]) => [name, fmt(data?.[k]) + " " + unit]),
    ["Trạng thái khí", data?.gas_status || "—"],
    [
      "Chế độ ngủ",
      data?.sleep_mode == null ? "—" : data.sleep_mode ? "Bật" : "Tắt",
    ],
  ];
  return (
    <>
      <View style={[s.card, s.panel]}>
        <Heading label="MQTT OVER WSS" title="Kết nối EMQX Cloud" />
        {inputs.map(([key, label]) => (
          <View key={key} style={{ marginTop: 14, gap: 6 }}>
            <Text style={[s.body, { fontWeight: "500" }]}>{label}</Text>
            <TextInput
              accessibilityLabel={label}
              style={[
                s.control,
                focus === key && {
                  borderColor: c.accent,
                  outlineWidth: 2,
                  outlineOffset: 3,
                  outlineColor: c.accent,
                },
              ]}
              onFocus={() => setFocus(key)}
              onBlur={() => setFocus("")}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              importantForAutofill="no"
              secureTextEntry={key === "password"}
              keyboardType={key === "url" ? "url" : "default"}
              value={form[key]}
              onChangeText={(value) => {
                setError("");
                setForm({ ...form, [key]: value });
              }}
              onSubmitEditing={key === "password" ? submit : undefined}
            />
          </View>
        ))}
        <View style={[s.row, { marginTop: 14, flexWrap: "wrap", rowGap: 6 }]}>
          <Button title="Kết nối thiết bị" press={submit} />
          {!demo && (
            <Button
              title="Về chế độ mẫu"
              secondary
              press={() => {
                setForm({ ...form, password: "" });
                setError("");
                disconnect();
              }}
            />
          )}
        </View>
        <Text accessibilityLiveRegion="polite" style={s.p}>
          {error || (demo ? "Đang xem dữ liệu mẫu." : status)}
        </Text>
      </View>
      <View style={[s.card, s.panel, { marginTop: 14 }]}>
        <Heading label="LỆNH THỦ CÔNG" title="Điều khiển thiết bị" />
        {devices.map(([key, name]) => {
          const on = data?.[key],
            action = on ? "Tắt" : "Bật";
          return (
            <View style={s.device} key={key}>
              <Text style={[s.body, { fontWeight: "700" }]}>{name}</Text>
              <Text style={s.body}>{stateLabel(on)}</Text>
              <View style={{ marginLeft: "auto" }}>
                <Button
                  title={action}
                  label={action + " " + name}
                  disabled={!live || pending || on == null}
                  press={() => send(key, !on)}
                />
              </View>
            </View>
          );
        })}
        <Text accessibilityLiveRegion="polite" style={s.p}>
          {notice ||
            (live
              ? "Sẵn sàng nhận lệnh."
              : "Kết nối và chờ telemetry trực tiếp để điều khiển.")}
        </Text>
      </View>
      <View style={[s.card, s.panel, { marginTop: 20 }]}>
        <Heading label="CHẨN ĐOÁN" title="Cảm biến khí" />
        {diagnostics.map(([label, value]) => (
          <View style={s.device} key={label}>
            <Text style={s.body}>{label}</Text>
            <Text
              style={{
                marginLeft: "auto",
                flexShrink: 1,
                fontSize: 13,
                fontWeight: "700",
                color: c.muted,
              }}
            >
              {value}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}
