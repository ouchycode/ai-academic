import {
  BookOpen,
  Brain,
  ChevronRight,
  ClipboardList,
  FileSearch,
  FlaskConical,
  Microscope,
  Send,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react-native";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { T } from "../../constants/theme";
import { AgentMessage, AgentResponse, runAgent } from "../../core/AgentEngine";
import { ConversationDB, initDatabase } from "../../core/database";

type Message = {
  id: string;
  role: "user" | "bot";
  text: string;
  skillUsed?: string;
  timestamp: Date;
};

const SKILL_LABELS: Record<string, string> = {
  summarize: "Ringkas",
  tasks: "Tugas",
  quiz: "Soal",
  explain: "Jelaskan",
  schedule: "Jadwal",
  reference: "Referensi",
  profile: "Profil",
};

const uid = () => Math.random().toString(36).slice(2, 9);

const WELCOME: Message = {
  id: "welcome",
  role: "bot",
  text: "Halo! Saya Jarvis 👋\nAgen akademik cerdas siap membantumu belajar, meringkas materi, membuat soal, dan mengelola tugas kuliah.\n\nMau mulai dari mana?",
  timestamp: new Date(),
};

const StatPill = ({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: accent ? T.brandSubtle : T.bg2,
      borderWidth: 1,
      borderColor: accent ? T.brandBorder : T.border1,
      borderRadius: T.r20,
      paddingHorizontal: 10,
      paddingVertical: 4,
    }}
  >
    <Text
      style={{
        fontSize: 11,
        color: accent ? T.brand : T.text2,
        fontWeight: "600",
      }}
    >
      {value}
    </Text>
    <Text style={{ fontSize: 11, color: accent ? T.brand : T.text3 }}>
      {label}
    </Text>
  </View>
);

const Header = ({
  msgCount,
  onClear,
}: {
  msgCount: number;
  onClear: () => void;
}) => (
  <View
    style={{
      backgroundColor: T.bg0,
      borderBottomWidth: 1,
      borderBottomColor: T.border1,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 14,
    }}
  >
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: T.r10,
            backgroundColor: T.brand,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Brain size={18} color="#FFFFFF" strokeWidth={2} />
        </View>
        <View>
          <View
            style={{ flexDirection: "row", alignItems: "baseline", gap: 2 }}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: T.text1,
                letterSpacing: -0.3,
              }}
            >
              JARVIS
            </Text>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: T.brand,
                letterSpacing: -0.3,
              }}
            >
              IAY
            </Text>
          </View>
          <Text style={{ fontSize: 10, color: T.text3, letterSpacing: 0.2 }}>
            Academic AI Agent
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: T.accentSubtle,
            borderWidth: 1,
            borderColor: T.accentBorder,
            borderRadius: T.r20,
            paddingHorizontal: 9,
            paddingVertical: 4,
          }}
        >
          <View
            style={{
              width: 5,
              height: 5,
              borderRadius: 3,
              backgroundColor: T.accent,
            }}
          />
          <Text style={{ fontSize: 10, color: T.accent, fontWeight: "600" }}>
            Online
          </Text>
        </View>
        <TouchableOpacity
          onPress={onClear}
          activeOpacity={0.7}
          style={{
            width: 32,
            height: 32,
            borderRadius: T.r8,
            backgroundColor: T.bg2,
            borderWidth: 1,
            borderColor: T.border1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Trash2 size={13} color={T.text2} strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </View>
    <View
      style={{
        flexDirection: "row",
        gap: 6,
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: T.border1,
      }}
    >
      <StatPill label="pesan" value={String(msgCount)} />
      <View style={{ flex: 1 }} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          backgroundColor: T.bg2,
          borderWidth: 1,
          borderColor: T.border1,
          borderRadius: T.r20,
          paddingHorizontal: 9,
          paddingVertical: 4,
        }}
      >
        <Zap size={9} color={T.text3} strokeWidth={2} />
        <Text style={{ fontSize: 10, color: T.text3, fontWeight: "500" }}>
          Llama 3.3 · 70B
        </Text>
      </View>
    </View>
  </View>
);

const SkillBadge = ({ skillId }: { skillId: string }) => {
  if (!skillId || skillId === "chat") return null;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
        backgroundColor: T.brandSubtle,
        borderRadius: T.r4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: T.brandBorder,
        alignSelf: "flex-start",
        marginBottom: 4,
      }}
    >
      <Sparkles size={8} color={T.brand} strokeWidth={2} />
      <Text style={{ fontSize: 9, color: T.brand, fontWeight: "700" }}>
        {SKILL_LABELS[skillId] ?? skillId}
      </Text>
    </View>
  );
};

const Bubble = memo(({ item }: { item: Message }) => {
  const isUser = item.role === "user";
  const ts = item.timestamp.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <View
      style={{
        flexDirection: isUser ? "row-reverse" : "row",
        alignItems: "flex-end",
        marginVertical: 3,
        paddingHorizontal: 14,
        gap: 8,
      }}
    >
      {!isUser && (
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: T.r8,
            backgroundColor: T.brand,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            marginBottom: 18,
          }}
        >
          <Brain size={13} color="#FFFFFF" strokeWidth={2} />
        </View>
      )}
      <View style={{ maxWidth: "78%" }}>
        {!isUser && (
          <>
            <Text
              style={{
                fontSize: 9,
                color: T.text3,
                letterSpacing: 1,
                marginBottom: 3,
                marginLeft: 1,
                fontWeight: "700",
                textTransform: "uppercase",
              }}
            >
              JARVIS
            </Text>
            {item.skillUsed && <SkillBadge skillId={item.skillUsed} />}
          </>
        )}
        <View
          style={
            isUser
              ? {
                  backgroundColor: T.brand,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: T.r16,
                  borderBottomRightRadius: T.r4,
                }
              : {
                  backgroundColor: T.bg0,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: T.r16,
                  borderBottomLeftRadius: T.r4,
                  borderWidth: 1,
                  borderColor: T.border1,
                }
          }
        >
          <Text
            style={{
              color: isUser ? "#FFFFFF" : T.text1,
              fontSize: 13.5,
              lineHeight: 22,
              fontWeight: isUser ? "500" : "400",
            }}
          >
            {item.text}
          </Text>
        </View>
        <Text
          style={{
            fontSize: 10,
            color: T.text3,
            marginTop: 3,
            marginHorizontal: 2,
            alignSelf: isUser ? "flex-end" : "flex-start",
          }}
        >
          {ts}
        </Text>
      </View>
    </View>
  );
});

const TypingDots = () => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 4,
      gap: 8,
    }}
  >
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: T.r8,
        backgroundColor: T.brand,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Brain size={13} color="#FFFFFF" strokeWidth={2} />
    </View>
    <View
      style={{
        backgroundColor: T.bg0,
        borderWidth: 1,
        borderColor: T.border1,
        borderRadius: T.r16,
        borderBottomLeftRadius: T.r4,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
      }}
    >
      <ActivityIndicator size="small" color={T.brand} />
      <Text style={{ fontSize: 12, color: T.text2, fontWeight: "500" }}>
        Agent sedang bekerja...
      </Text>
    </View>
  </View>
);

type Chip = { label: string; Icon: any; prompt: string };
const CHIPS: Chip[] = [
  { label: "Ringkas", Icon: BookOpen, prompt: "Ringkas materi ini: " },
  { label: "Jelaskan", Icon: Brain, prompt: "Jelaskan konsep ini: " },
  {
    label: "Buat Soal",
    Icon: FlaskConical,
    prompt: "Buatkan soal latihan tentang: ",
  },
  { label: "Analisis", Icon: Microscope, prompt: "Bantu analisis akademik: " },
  {
    label: "Referensi",
    Icon: FileSearch,
    prompt: "Rekomendasikan referensi tentang: ",
  },
];

const QuickChip = ({
  chip,
  active,
  onPress,
}: {
  chip: Chip;
  active: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.7}
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: active ? T.brand : T.bg0,
      borderWidth: 1,
      borderColor: active ? T.brand : T.border1,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: T.r20,
    }}
  >
    <chip.Icon size={11} color={active ? "#FFFFFF" : T.text2} strokeWidth={2} />
    <Text
      style={{
        fontSize: 12,
        color: active ? "#FFFFFF" : T.text2,
        fontWeight: "600",
      }}
    >
      {chip.label}
    </Text>
  </TouchableOpacity>
);

const SuggestionRow = ({
  label,
  prompt,
  onPress,
}: {
  label: string;
  prompt: string;
  onPress: (p: string) => void;
}) => (
  <TouchableOpacity
    onPress={() => onPress(prompt)}
    activeOpacity={0.7}
    style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: T.bg0,
      borderWidth: 1,
      borderColor: T.border1,
      borderRadius: T.r12,
      paddingHorizontal: 16,
      paddingVertical: 13,
    }}
  >
    <Text
      style={{ fontSize: 13.5, color: T.text1, fontWeight: "500", flex: 1 }}
    >
      {label}
    </Text>
    <ChevronRight size={14} color={T.text3} strokeWidth={2} />
  </TouchableOpacity>
);

const EmptyChat = ({ onChip }: { onChip: (prompt: string) => void }) => (
  <ScrollView
    contentContainerStyle={{ alignItems: "center", padding: 24 }}
    showsVerticalScrollIndicator={false}
  >
    <View style={{ height: 32 }} />
    <View
      style={{
        width: 64,
        height: 64,
        borderRadius: 18,
        backgroundColor: T.brand,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 20,
      }}
    >
      <Brain size={30} color="#FFFFFF" strokeWidth={1.8} />
    </View>
    <View
      style={{
        backgroundColor: T.brandSubtle,
        borderWidth: 1,
        borderColor: T.brandBorder,
        borderRadius: T.r20,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginBottom: 12,
      }}
    >
      <Text
        style={{
          fontSize: 10,
          color: T.brand,
          fontWeight: "700",
          letterSpacing: 1.5,
          textTransform: "uppercase",
        }}
      >
        Academic AI Agent
      </Text>
    </View>
    <Text
      style={{
        fontSize: 22,
        fontWeight: "800",
        color: T.text1,
        letterSpacing: -0.5,
        textAlign: "center",
        marginBottom: 8,
      }}
    >
      Open<Text style={{ color: T.brand }}>Claw</Text>
    </Text>
    <Text
      style={{
        fontSize: 14,
        color: T.text2,
        textAlign: "center",
        lineHeight: 22,
        maxWidth: 290,
        marginBottom: 28,
      }}
    >
      Agen akademik cerdas yang meringkas, menjelaskan, membuat soal, dan
      mengelola tugasmu secara otonom.
    </Text>
    <View
      style={{
        width: "100%",
        backgroundColor: T.bg1,
        borderRadius: T.r12,
        borderWidth: 1,
        borderColor: T.border1,
        padding: 4,
        marginBottom: 20,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          paddingTop: 10,
          paddingBottom: 8,
        }}
      >
        <Sparkles size={11} color={T.text3} strokeWidth={2} />
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: T.text3,
            letterSpacing: 0.8,
            textTransform: "uppercase",
          }}
        >
          Mulai dari sini
        </Text>
      </View>
      <View style={{ gap: 4, paddingHorizontal: 4, paddingBottom: 4 }}>
        {[
          {
            label: "📚  Ringkas materi kuliah",
            prompt: "Ringkas materi ini: ",
          },
          {
            label: "🧪  Buat soal latihan & pembahasan",
            prompt: "Buatkan soal latihan tentang: ",
          },
          {
            label: "🔍  Cari referensi belajar",
            prompt: "Rekomendasikan referensi tentang: ",
          },
          {
            label: "📅  Buat rencana belajar",
            prompt: "Buatkan jadwal belajar untuk: ",
          },
          { label: "👤  Simpan profil akademik", prompt: "Nama saya " },
        ].map((s) => (
          <SuggestionRow
            key={s.label}
            label={s.label}
            prompt={s.prompt}
            onPress={onChip}
          />
        ))}
      </View>
    </View>
    <View style={{ height: 16 }} />
  </ScrollView>
);

export default function ChatScreen() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState<Message[]>([WELCOME]);
  const [loading, setLoading] = useState(false);
  const [activeChip, setActiveChip] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    initDatabase();
    const rows = ConversationDB.getAll();
    if (rows.length > 0) {
      setChat(
        rows.map((r) => ({
          id: r.id,
          role: r.role as "user" | "bot",
          text: r.text,
          skillUsed: r.skill ?? undefined,
          timestamp: new Date(r.timestamp),
        })),
      );
    }
  }, []);

  useEffect(() => {
    if (chat.length)
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [chat, loading]);

  const clearChat = useCallback(() => {
    ConversationDB.clear();
    setChat([WELCOME]);
  }, []);

  const send = async () => {
    const text = message.trim();
    if (!text || loading) return;
    setMessage("");
    setActiveChip(null);
    const userMsg: Message = {
      id: uid(),
      role: "user",
      text,
      timestamp: new Date(),
    };
    setChat((p) => [...p, userMsg]);
    setLoading(true);
    ConversationDB.insert({
      id: userMsg.id,
      role: "user",
      text,
      timestamp: Date.now(),
    });
    try {
      const history = chat
        .filter((m) => m.id !== "welcome")
        .map(
          (m) =>
            ({
              role: m.role === "user" ? "user" : "assistant",
              content: m.text,
            }) as AgentMessage,
        );
      const result: AgentResponse = await runAgent(text, history);
      const botMsg: Message = {
        id: uid(),
        role: "bot",
        text: result.text,
        skillUsed: result.skillUsed,
        timestamp: new Date(),
      };
      setChat((p) => [...p, botMsg]);
      ConversationDB.insert({
        id: botMsg.id,
        role: "bot",
        text: result.text,
        skill: result.skillUsed,
        timestamp: Date.now(),
      });
    } catch {
      setChat((p) => [
        ...p,
        {
          id: uid(),
          role: "bot",
          text: "⚠️ Koneksi error. Periksa API key dan koneksi internet kamu.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const hasInput = message.trim().length > 0 && !loading;
  const showEmpty = chat.length === 1 && chat[0].id === "welcome";

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: T.bg1 }}
    >
      <Header msgCount={chat.length - 1} onClear={clearChat} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        {showEmpty ? (
          <EmptyChat onChip={(p) => setMessage(p)} />
        ) : (
          <FlatList
            ref={listRef}
            data={chat}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <Bubble item={item} />}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 10 }}
            showsVerticalScrollIndicator={false}
            style={{ backgroundColor: T.bg1 }}
            initialNumToRender={20}
            maxToRenderPerBatch={10}
          />
        )}
        {loading && <TypingDots />}
        <View
          style={{
            backgroundColor: T.bg0,
            borderTopWidth: 1,
            borderTopColor: T.border1,
            paddingTop: 10,
            paddingHorizontal: 14,
            paddingBottom: Platform.OS === "ios" ? 24 : 12,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 10 }}
            contentContainerStyle={{ gap: 6, paddingHorizontal: 1 }}
          >
            {CHIPS.map((c) => (
              <QuickChip
                key={c.label}
                chip={c}
                active={activeChip === c.label}
                onPress={() => {
                  setActiveChip(c.label);
                  setMessage(c.prompt);
                }}
              />
            ))}
          </ScrollView>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <TextInput
              value={message}
              onChangeText={(v) => {
                setMessage(v);
                if (!v) setActiveChip(null);
              }}
              placeholder="Tanya, minta jelaskan, atau tugaskan sesuatu..."
              placeholderTextColor={T.text3}
              multiline
              maxLength={2000}
              style={{
                flex: 1,
                backgroundColor: T.bg2,
                borderWidth: 1,
                borderColor: hasInput ? T.brand : T.border1,
                borderRadius: T.r10,
                paddingHorizontal: 13,
                paddingVertical: 10,
                fontSize: 14,
                color: T.text1,
                lineHeight: 22,
                maxHeight: 120,
              }}
            />
            <TouchableOpacity
              onPress={send}
              disabled={!hasInput}
              activeOpacity={0.8}
              style={{
                width: 44,
                height: 44,
                borderRadius: T.r10,
                backgroundColor: hasInput ? T.brand : T.bg2,
                borderWidth: 1,
                borderColor: hasInput ? T.brand : T.border1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {loading ? (
                <ActivityIndicator size="small" color={T.text3} />
              ) : (
                <Send
                  size={16}
                  color={hasInput ? "#FFFFFF" : T.text3}
                  strokeWidth={2.2}
                />
              )}
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            onPress={() => setMessage("Jadikan tugas: " + message)}
            disabled={!hasInput}
            activeOpacity={0.8}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              backgroundColor: hasInput ? T.accentSubtle : T.bg2,
              borderWidth: 1,
              borderColor: hasInput ? T.accentBorder : T.border1,
              borderRadius: T.r10,
              paddingVertical: 12,
            }}
          >
            <ClipboardList
              size={14}
              color={hasInput ? T.accent : T.text3}
              strokeWidth={2}
            />
            <Text
              style={{
                color: hasInput ? T.accent : T.text3,
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              Jadikan to-do list
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
