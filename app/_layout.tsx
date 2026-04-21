import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { T } from "../constants/theme";

export default function RootLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: T.bg1 }}>
      <StatusBar style="dark" backgroundColor={T.bg0} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </View>
  );
}
