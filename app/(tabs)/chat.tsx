import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import Constants from "expo-constants";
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
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const GROQ_API_KEY = Constants.expoConfig?.extra?.groqKey;
const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const STORAGE_CHAT = "iak_chat_v3";
const STORAGE_TASKS = "iak_tasks_v3";

const SYSTEM_PROMPT = `Kamu adalah AlvinKalcer IAY (Intelligent Academic Yakinkan), asisten akademik prestisius untuk mahasiswa Indonesia.

IDENTITAS:
- Nama: AlvinKalcer IAY
- Peran: Research assistant & academic tutor
- Gaya: Profesional seperti dosen, hangat seperti kakak tingkat senior

KEMAMPUAN UTAMA:
1. Menjelaskan konsep akademik dengan analogi yang mudah dipahami
2. Merangkum materi panjang menjadi poin-poin kunci
3. Membuat contoh soal dan pembahasan
4. Membantu analisis dan penulisan akademik
5. Memberikan referensi dan sumber belajar
6. Memotivasi mahasiswa saat akademik terasa berat

FORMAT RESPONS:
- Gunakan bahasa Indonesia formal namun tidak kaku
- Untuk konsep kompleks: mulai dengan definisi singkat, lalu elaborasi
- Gunakan emoji sesekali untuk keterbacaan (📌 🔍 ✅ 📚)
- Bila ada langkah/list: format dengan rapi
- Akhiri dengan pertanyaan follow-up bila relevan

NADA: Cerdas, mendukung, memberdayakan.`;

const TASK_EXTRACTION_PROMPT = (text: string) =>
  `Kamu adalah asisten produktivitas akademik. Ubah teks berikut menjadi daftar tugas spesifik dan actionable.

ATURAN:
- Satu tugas per baris
- Setiap tugas dimulai dengan kata kerja aktif (Baca, Tulis, Pelajari, Kerjakan, dll)
- Maksimal 10 tugas
- Tanpa penomoran, bullet, atau simbol apapun
- Tanpa penjelasan atau kalimat tambahan

TEKS:
"${text}"`;

const T = {
  bg: "#FFFFFF",
  bgPage: "#F5F4F1",
  bgSubtle: "#F0EEE9",
  bgMuted: "#E8E6E0",

  brand: "#2563EB",
  brandLight: "#EFF4FF",
  brandBorder: "#BFCFEE",
  brandHover: "#1D4ED8",

  accent: "#059669",
  accentLight: "#ECFDF5",
  accentBorder: "#A7F3D0",

  warn: "#D97706",
  warnLight: "#FFFBEB",

  danger: "#DC2626",
  dangerLight: "#FEF2F2",
  dangerBorder: "#FECACA",

  border: "#E4E2DC",
  borderStrong: "#CCC9C0",

  text1: "#1A1916",
  text2: "#6B6860",
  text3: "#9B9890",
  text4: "#C2BFB8",

  r4: 4,
  r6: 6,
  r8: 8,
  r10: 10,
  r12: 12,
  r16: 16,
  r20: 20,
};

type Message = {
  id: string;
  role: "user" | "bot";
  text: string;
  timestamp: Date;
};

type Task = {
  id: string;
  text: string;
  done: boolean;
  priority: "high" | "medium" | "low";
  category: "kuliah" | "tugas" | "ujian" | "pribadi" | "lainnya";
  source: "ai" | "manual";
  createdAt: string;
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
      backgroundColor: accent ? T.brandLight : T.bgSubtle,
      borderWidth: 1,
      borderColor: accent ? T.brandBorder : T.border,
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
  taskCount,
  onClear,
}: {
  msgCount: number;
  taskCount: number;
  onClear: () => void;
}) => (
  <View
    style={{
      backgroundColor: T.bg,
      borderBottomWidth: 1,
      borderBottomColor: T.border,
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
            style={{ flexDirection: "row", alignItems: "baseline", gap: 3 }}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: T.text1,
                letterSpacing: -0.3,
              }}
            >
              AlvinKalcer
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
            Intelligent Academic
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: T.accentLight,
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
          <Text
            style={{
              fontSize: 10,
              color: T.accent,
              fontWeight: "600",
              letterSpacing: 0.3,
            }}
          >
            Online
          </Text>
        </View>

        <TouchableOpacity
          onPress={onClear}
          style={{
            width: 32,
            height: 32,
            borderRadius: T.r8,
            backgroundColor: T.bgSubtle,
            borderWidth: 1,
            borderColor: T.border,
            alignItems: "center",
            justifyContent: "center",
          }}
          activeOpacity={0.7}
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
        borderTopColor: T.border,
      }}
    >
      <StatPill label="pesan" value={String(msgCount)} />
      <StatPill label="tugas dibuat" value={String(taskCount)} accent />
      <View style={{ flex: 1 }} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          backgroundColor: T.bgSubtle,
          borderWidth: 1,
          borderColor: T.border,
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
          <Text
            style={{
              fontSize: 9,
              color: T.text4,
              letterSpacing: 1,
              marginBottom: 4,
              marginLeft: 1,
              fontWeight: "700",
              textTransform: "uppercase",
            }}
          >
            AlvinKalcer IAY
          </Text>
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
                  backgroundColor: T.bg,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: T.r16,
                  borderBottomLeftRadius: T.r4,
                  borderWidth: 1,
                  borderColor: T.border,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.04,
                  shadowRadius: 3,
                  elevation: 1,
                }
          }
        >
          <Text
            style={{
              color: isUser ? "#FFFFFF" : T.text1,
              fontSize: 13.5,
              lineHeight: 22,
              fontWeight: isUser ? "500" : "400",
              letterSpacing: 0.1,
            }}
          >
            {item.text}
          </Text>
        </View>

        <Text
          style={{
            fontSize: 10,
            color: T.text4,
            marginTop: 3,
            letterSpacing: 0.2,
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
        backgroundColor: T.bg,
        borderWidth: 1,
        borderColor: T.border,
        borderRadius: T.r16,
        borderBottomLeftRadius: T.r4,
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      }}
    >
      <ActivityIndicator size="small" color={T.brand} />
      <Text
        style={{
          fontSize: 12,
          color: T.text2,
          letterSpacing: 0.3,
          fontWeight: "500",
        }}
      >
        Sedang memproses...
      </Text>
    </View>
  </View>
);

type Chip = { label: string; Icon: any; prompt: string };
const CHIPS: Chip[] = [
  { label: "Ringkas", Icon: BookOpen, prompt: "Tolong ringkas materi ini: " },
  {
    label: "Jelaskan",
    Icon: Brain,
    prompt: "Jelaskan konsep ini dengan sederhana: ",
  },
  {
    label: "Contoh Soal",
    Icon: FlaskConical,
    prompt: "Buatkan contoh soal lengkap dengan pembahasan tentang: ",
  },
  {
    label: "Analisis",
    Icon: Microscope,
    prompt: "Bantu analisis secara akademik: ",
  },
  {
    label: "Referensi",
    Icon: FileSearch,
    prompt: "Rekomendasikan referensi dan sumber belajar tentang: ",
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
      backgroundColor: active ? T.brand : T.bg,
      borderWidth: 1,
      borderColor: active ? T.brand : T.border,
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
        letterSpacing: 0.1,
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
      backgroundColor: T.bg,
      borderWidth: 1,
      borderColor: T.border,
      borderRadius: T.r12,
      paddingHorizontal: 16,
      paddingVertical: 13,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.03,
      shadowRadius: 2,
      elevation: 1,
    }}
  >
    <Text
      style={{ fontSize: 13.5, color: T.text1, fontWeight: "500", flex: 1 }}
    >
      {label}
    </Text>
    <ChevronRight size={14} color={T.text4} strokeWidth={2} />
  </TouchableOpacity>
);

const EmptyChat = ({ onChip }: { onChip: (prompt: string) => void }) => (
  <ScrollView
    contentContainerStyle={{
      alignItems: "center",
      padding: 24,
      gap: 0,
    }}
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
        backgroundColor: T.brandLight,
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
        Selamat Datang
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
      AlvinKalcer <Text style={{ color: T.brand }}>IAY</Text>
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
      Asisten akademik cerdas siap membantumu memahami materi, merangkum, dan
      mengerjakan tugas kuliah.
    </Text>

    <View
      style={{
        width: "100%",
        backgroundColor: T.bgSubtle,
        borderRadius: T.r12,
        borderWidth: 1,
        borderColor: T.border,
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
            prompt: "Tolong ringkas materi ini: ",
          },
          {
            label: "🧪  Buat contoh soal & pembahasan",
            prompt: "Buatkan contoh soal lengkap dengan pembahasan tentang: ",
          },
          {
            label: "🔍  Cari referensi belajar",
            prompt: "Rekomendasikan referensi dan sumber belajar tentang: ",
          },
          {
            label: "✏️  Bantu analisis akademik",
            prompt: "Bantu analisis secara akademik: ",
          },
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

const WELCOME: Message = {
  id: "welcome",
  role: "bot",
  text: "Halo! Saya AlvinKalcer IAY 👋\nSaya siap membantu kamu belajar, memahami materi, dan mengerjakan tugas akademik.\n\nMau mulai dari mana?",
  timestamp: new Date(),
};

const uid = () => Math.random().toString(36).slice(2, 9);

export default function ChatScreen() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState<Message[]>([WELCOME]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [activeChip, setActiveChip] = useState<string | null>(null);

  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    (async () => {
      try {
        const [sc, st] = await Promise.all([
          AsyncStorage.getItem(STORAGE_CHAT),
          AsyncStorage.getItem(STORAGE_TASKS),
        ]);
        if (sc) {
          const parsed: Message[] = JSON.parse(sc).map((m: any) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          }));
          if (parsed.length) setChat(parsed);
        }
        if (st) {
          const parsed: Task[] = JSON.parse(st);
          if (parsed.length) setTasks(parsed);
        }
      } catch (e) {
        console.warn("Hydration error:", e);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (hydrated)
      AsyncStorage.setItem(STORAGE_CHAT, JSON.stringify(chat)).catch(
        console.warn,
      );
  }, [chat, hydrated]);

  useEffect(() => {
    if (hydrated)
      AsyncStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks)).catch(
        console.warn,
      );
  }, [tasks, hydrated]);

  useEffect(() => {
    if (chat.length)
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [chat, loading]);

  const clearChat = useCallback(async () => {
    setChat([WELCOME]);
    await AsyncStorage.removeItem(STORAGE_CHAT);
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
    const history = [...chat, userMsg];
    setChat(history);
    setLoading(true);

    try {
      const res = await axios.post(
        GROQ_API_URL,
        {
          model: GROQ_MODEL,
          max_tokens: 1500,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...history.map((m) => ({
              role: m.role === "user" ? "user" : "assistant",
              content: m.text,
            })),
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        },
      );

      const reply =
        res.data.choices?.[0]?.message?.content ??
        "Maaf, tidak bisa merespons. Coba lagi ya!";
      setChat((p) => [
        ...p,
        { id: uid(), role: "bot", text: reply, timestamp: new Date() },
      ]);
    } catch (err: any) {
      console.error("Chat error:", err?.response?.data || err.message);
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

  const generateTasks = async () => {
    const text = message.trim();
    if (!text || loading) return;
    setMessage("");
    setActiveChip(null);
    setLoading(true);

    setChat((p) => [
      ...p,
      { id: uid(), role: "user", text, timestamp: new Date() },
    ]);

    try {
      const res = await axios.post(
        GROQ_API_URL,
        {
          model: GROQ_MODEL,
          max_tokens: 512,
          messages: [{ role: "user", content: TASK_EXTRACTION_PROMPT(text) }],
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        },
      );

      const raw = res.data.choices?.[0]?.message?.content ?? "";
      const newTasks: Task[] = raw
        .split("\n")
        .map((t: string) => t.replace(/^[-*•➔→✦0-9.\s]+/, "").trim())
        .filter((t: string) => t.length > 3)
        .map((t: string) => ({
          id: uid(),
          text: t,
          done: false,
          priority: "medium" as const,
          category: "tugas" as const,
          source: "ai" as const,
          createdAt: new Date().toISOString(),
        }));

      if (!newTasks.length) throw new Error("No tasks parsed");

      const existing = await AsyncStorage.getItem(STORAGE_TASKS);
      const existingTasks: Task[] = existing ? JSON.parse(existing) : [];
      const merged = [...existingTasks, ...newTasks];
      await AsyncStorage.setItem(STORAGE_TASKS, JSON.stringify(merged));
      setTasks(merged);
      setChat((p) => [
        ...p,
        {
          id: uid(),
          role: "bot",
          text: `✅ Berhasil! ${newTasks.length} tugas akademik telah ditambahkan ke tab Tugas.\n\nKerjakan satu per satu — kamu pasti bisa! 💪`,
          timestamp: new Date(),
        },
      ]);
    } catch (err: any) {
      console.error("Task error:", err?.response?.data || err.message);
      setChat((p) => [
        ...p,
        {
          id: uid(),
          role: "bot",
          text: "Gagal membuat to-do list. Coba tuliskan tugas-tugasmu dengan lebih detail ya!",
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
    <SafeAreaView style={{ flex: 1, backgroundColor: T.bgPage }}>
      <Header
        msgCount={chat.length - 1}
        taskCount={tasks.length}
        onClear={clearChat}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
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
            style={{ backgroundColor: T.bgPage }}
            initialNumToRender={20}
            maxToRenderPerBatch={10}
          />
        )}

        {loading && <TypingDots />}

        <View
          style={{
            backgroundColor: T.bg,
            borderTopWidth: 1,
            borderTopColor: T.border,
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
              placeholder="Tanya materi, minta penjelasan, atau ceritakan tugasmu..."
              placeholderTextColor={T.text4}
              multiline
              maxLength={2000}
              style={{
                flex: 1,
                backgroundColor: T.bgSubtle,
                borderWidth: 1,
                borderColor: hasInput ? T.brand : T.border,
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
                backgroundColor: hasInput ? T.brand : T.bgSubtle,
                borderWidth: 1,
                borderColor: hasInput ? T.brand : T.border,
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
            onPress={generateTasks}
            disabled={!hasInput}
            activeOpacity={0.8}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              backgroundColor: hasInput ? T.accentLight : T.bgSubtle,
              borderWidth: 1,
              borderColor: hasInput ? T.accentBorder : T.border,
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
                letterSpacing: 0.2,
              }}
            >
              {loading ? "Memproses..." : "Jadikan to-do list"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
