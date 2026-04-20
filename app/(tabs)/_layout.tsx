import { Tabs } from "expo-router";
import { BookMarked, MessageSquare, NotebookPen } from "lucide-react-native";
import { Platform, Text, View } from "react-native";

const T = {
  bg: "#FFFFFF",
  brand: "#2563EB",
  brandLight: "#EFF4FF",
  brandBorder: "#BFCFEE",
  border: "#E4E2DC",
  text3: "#9B9890",
};

function TabIcon({
  Icon,
  focused,
  label,
  badge,
}: {
  Icon: any;
  focused: boolean;
  label: string;
  badge?: number;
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
              backgroundColor: T.brandLight,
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
        {badge != null && badge > 0 && (
          <View
            style={{
              position: "absolute",
              top: 1,
              right: 1,
              minWidth: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: T.brand,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 3,
            }}
          >
            <Text style={{ fontSize: 8, color: "#FFFFFF", fontWeight: "800" }}>
              {badge > 99 ? "99+" : badge}
            </Text>
          </View>
        )}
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
          backgroundColor: T.bg,
          borderTopWidth: 1,
          borderTopColor: T.border,
          height: Platform.OS === "ios" ? 84 : 64,
          paddingBottom: Platform.OS === "ios" ? 24 : 8,
          paddingTop: 0,
          elevation: 0,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -1 },
          shadowOpacity: 0.04,
          shadowRadius: 4,
        },
        tabBarShowLabel: false,
        tabBarItemStyle: {
          height: Platform.OS === "ios" ? 60 : 56,
        },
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
