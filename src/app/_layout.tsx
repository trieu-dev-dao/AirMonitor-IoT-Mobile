import { useEffect, useRef } from "react";
import { Slot, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Header, Navbar } from "../components/Header";
import { MonitorProvider } from "../context/Monitor";
import { c } from "../theme";

export default function Layout() {
  const { width } = useWindowDimensions();
  const gutter = Math.max(16, width * 0.04);
  const path = usePathname();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [path]);
  return (
    <MonitorProvider>
      <StatusBar style="dark" />
      <SafeAreaView
        style={{ flex: 1, backgroundColor: c.surface }}
        edges={["top", "left", "right"]}
      >
        <SafeAreaView
          style={{ flex: 1, backgroundColor: c.bg }}
          edges={["bottom"]}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              ref={scroll}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={false}
            >
              <Navbar gutter={gutter} />
              <View
                style={{
                  paddingHorizontal: gutter,
                  paddingTop: 23,
                  paddingBottom: 42,
                }}
              >
                <Header />
                <Slot />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaView>
    </MonitorProvider>
  );
}
