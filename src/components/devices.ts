import { Fan, Droplets } from "lucide-react-native";
export const devices = [
  ["fan", "Quạt", Fan],
  ["mist", "Phun sương", Droplets],
] as const;
export function stateLabel(on: boolean | null | undefined) {
  return on == null ? "—" : on ? "Đang bật" : "Đang tắt";
}
