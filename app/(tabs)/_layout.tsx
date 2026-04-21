import { Tabs } from "expo-router";
import { BookMarked, MessageSquare, NotebookPen } from "lucide-react-native";
import { Platform, Text, View } from "react-native";
import { T } from "../../constants/theme";

function TabIcon({
  Icon,
  focused,
  label,
}: {
  Icon: any;
  focused: boolean;
  label: string;
}) {
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 8,
        width: 72,
      }}
    >
      <View
        style={{
          position: "relative",
          width: 44,
          height: 28,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 3,
        }}
      >
        {focused && (
          <View
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: T.brandSubtle,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: T.brandBorder,
            }}
          />
        )}
        <Icon
          size={16}
          color={focused ? T.brand : T.text3}
          strokeWidth={focused ? 2.5 : 1.8}
        />
      </View>
      <Text
        numberOfLines={1}
        style={{
          fontSize: 10,
          color: focused ? T.brand : T.text3,
          fontWeight: focused ? "700" : "500",
          letterSpacing: 0.2,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: T.bg0,
          borderTopWidth: 1,
          borderTopColor: T.border1,
          height: Platform.OS === "ios" ? 84 : 64,
          paddingBottom: Platform.OS === "ios" ? 24 : 8,
          paddingTop: 0,
          elevation: 0,
          shadowColor: "#2C2A29",
          shadowOffset: { width: 0, height: -1 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
        },
        tabBarShowLabel: false,
        tabBarItemStyle: { height: Platform.OS === "ios" ? 60 : 56 },
      }}
    >
      <Tabs.Screen
        name="chat"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={MessageSquare} focused={focused} label="Chat" />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={BookMarked} focused={focused} label="Tugas" />
          ),
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon Icon={NotebookPen} focused={focused} label="Catatan" />
          ),
        }}
      />
    </Tabs>
  );
}
