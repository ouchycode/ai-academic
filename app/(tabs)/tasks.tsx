import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import {
  AlertCircle,
  BookMarked,
  Calendar,
  Check,
  Filter,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react-native";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const T = {
  bg: "#FFFFFF",
  bgPage: "#F5F4F1",
  bgSubtle: "#F0EEE9",
  bgMuted: "#E8E6E0",

  brand: "#2563EB",
  brandLight: "#EFF4FF",
  brandBorder: "#BFCFEE",

  accent: "#059669",
  accentLight: "#ECFDF5",
  accentBorder: "#A7F3D0",

  danger: "#DC2626",
  dangerLight: "#FEF2F2",
  dangerBorder: "#FECACA",

  warn: "#D97706",
  warnLight: "#FFFBEB",
  warnBorder: "#FDE68A",

  success: "#059669",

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

export type Priority = "high" | "medium" | "low";
export type Category = "kuliah" | "tugas" | "ujian" | "pribadi" | "lainnya";

export type Task = {
  id: string;
  text: string;
  done: boolean;
  priority: Priority;
  category: Category;
  deadline?: string;
  note?: string;
  source: "ai" | "manual";
  createdAt: string;
};

const STORAGE_KEY = "iak_tasks_v3";
const uid = () => Math.random().toString(36).slice(2, 9);

const PRIORITY_CONFIG: Record<
  Priority,
  {
    label: string;
    color: string;
    light: string;
    border: string;
    dot: string;
  }
> = {
  high: {
    label: "Tinggi",
    color: T.danger,
    light: T.dangerLight,
    border: T.dangerBorder,
    dot: T.danger,
  },
  medium: {
    label: "Sedang",
    color: T.warn,
    light: T.warnLight,
    border: T.warnBorder,
    dot: T.warn,
  },
  low: {
    label: "Rendah",
    color: T.text3,
    light: T.bgSubtle,
    border: T.border,
    dot: T.text4,
  },
};

const CATEGORY_LABELS: Record<Category, string> = {
  kuliah: "🎓 Kuliah",
  tugas: "📝 Tugas",
  ujian: "📋 Ujian",
  pribadi: "👤 Pribadi",
  lainnya: "📌 Lainnya",
};

type FilterType = "all" | "active" | "done";

function SectionLabel({ text }: { text: string }) {
  return (
    <Text
      style={{
        fontSize: 10,
        fontWeight: "700",
        color: T.text3,
        letterSpacing: 0.8,
        textTransform: "uppercase",
        marginBottom: 6,
      }}
    >
      {text}
    </Text>
  );
}

function AddModal({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (task: Omit<Task, "id" | "done" | "source" | "createdAt">) => void;
}) {
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [category, setCategory] = useState<Category>("tugas");
  const [deadline, setDeadline] = useState("");

  const reset = () => {
    setText("");
    setPriority("medium");
    setCategory("tugas");
    setDeadline("");
  };

  const submit = () => {
    if (!text.trim()) return;
    onAdd({
      text: text.trim(),
      priority,
      category,
      deadline: deadline || undefined,
    });
    reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "#00000055",
          justifyContent: "flex-end",
        }}
      >
        <View
          style={{
            backgroundColor: T.bg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderColor: T.border,
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: Platform.OS === "ios" ? 36 : 20,
          }}
        >
          {/* Drag handle */}
          <View
            style={{
              width: 36,
              height: 4,
              borderRadius: 2,
              backgroundColor: T.bgMuted,
              alignSelf: "center",
              marginBottom: 18,
            }}
          />

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: T.text1,
                letterSpacing: -0.3,
              }}
            >
              Tugas Baru
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 28,
                height: 28,
                borderRadius: T.r8,
                backgroundColor: T.bgSubtle,
                borderWidth: 1,
                borderColor: T.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={14} color={T.text2} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <SectionLabel text="Deskripsi tugas" />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Contoh: Kerjakan soal latihan statistika hal 45–60"
            placeholderTextColor={T.text4}
            multiline
            maxLength={200}
            style={{
              backgroundColor: T.bgSubtle,
              borderWidth: 1,
              borderColor: text.trim() ? T.brand : T.border,
              borderRadius: T.r10,
              padding: 12,
              fontSize: 14,
              color: T.text1,
              lineHeight: 21,
              minHeight: 60,
              marginBottom: 18,
            }}
          />

          <SectionLabel text="Prioritas" />
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 18 }}>
            {(["high", "medium", "low"] as Priority[]).map((p) => {
              const cfg = PRIORITY_CONFIG[p];
              const active = priority === p;
              return (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPriority(p)}
                  activeOpacity={0.75}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: T.r8,
                    backgroundColor: active ? cfg.light : T.bgSubtle,
                    borderWidth: 1,
                    borderColor: active ? cfg.border : T.border,
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 5,
                  }}
                >
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: active ? cfg.dot : T.text4,
                    }}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      color: active ? cfg.color : T.text2,
                      fontWeight: "600",
                    }}
                  >
                    {cfg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <SectionLabel text="Kategori" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 18 }}
            contentContainerStyle={{ gap: 6 }}
          >
            {(Object.entries(CATEGORY_LABELS) as [Category, string][]).map(
              ([k, v]) => {
                const active = category === k;
                return (
                  <TouchableOpacity
                    key={k}
                    onPress={() => setCategory(k)}
                    activeOpacity={0.75}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: T.r20,
                      backgroundColor: active ? T.brandLight : T.bgSubtle,
                      borderWidth: 1,
                      borderColor: active ? T.brandBorder : T.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        color: active ? T.brand : T.text2,
                        fontWeight: active ? "700" : "500",
                      }}
                    >
                      {v}
                    </Text>
                  </TouchableOpacity>
                );
              },
            )}
          </ScrollView>

          <SectionLabel text="Deadline (opsional · DD/MM/YYYY)" />
          <TextInput
            value={deadline}
            onChangeText={setDeadline}
            placeholder="25/12/2025"
            placeholderTextColor={T.text4}
            keyboardType="numeric"
            style={{
              backgroundColor: T.bgSubtle,
              borderWidth: 1,
              borderColor: T.border,
              borderRadius: T.r10,
              padding: 12,
              fontSize: 14,
              color: T.text1,
              marginBottom: 20,
            }}
          />

          <TouchableOpacity
            onPress={submit}
            disabled={!text.trim()}
            activeOpacity={0.85}
            style={{
              backgroundColor: text.trim() ? T.brand : T.bgSubtle,
              borderRadius: T.r12,
              paddingVertical: 14,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: text.trim() ? T.brand : T.border,
            }}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: text.trim() ? "#FFFFFF" : T.text3,
                letterSpacing: 0.2,
              }}
            >
              Tambah Tugas
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function TaskCard({
  task,
  onToggle,
  onDelete,
}: {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const pCfg = PRIORITY_CONFIG[task.priority] ?? PRIORITY_CONFIG["medium"];

  const isOverdue = (() => {
    if (!task.deadline || task.done) return false;
    const parts = task.deadline.split("/");
    if (parts.length !== 3) return false;
    const d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    return d < new Date();
  })();

  return (
    <View
      style={{
        backgroundColor: T.bg,
        borderRadius: T.r12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: task.done ? T.border : T.border,
        opacity: task.done ? 0.65 : 1,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          backgroundColor: task.done ? T.bgMuted : pCfg.dot,
        }}
      />

      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          padding: 14,
          paddingLeft: 16,
          gap: 12,
        }}
      >
        <TouchableOpacity onPress={onToggle} style={{ marginTop: 2 }}>
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              borderWidth: 1.5,
              borderColor: task.done ? T.brand : T.borderStrong,
              backgroundColor: task.done ? T.brand : "transparent",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {task.done && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
          </View>
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "500",
              color: task.done ? T.text3 : T.text1,
              lineHeight: 21,
              letterSpacing: 0.1,
              textDecorationLine: task.done ? "line-through" : "none",
            }}
          >
            {task.text}
          </Text>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 5,
              marginTop: 8,
            }}
          >
            <View
              style={{
                backgroundColor: T.bgSubtle,
                borderRadius: T.r4,
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: T.border,
              }}
            >
              <Text style={{ fontSize: 10, color: T.text2, fontWeight: "500" }}>
                {CATEGORY_LABELS[task.category]}
              </Text>
            </View>

            <View
              style={{
                backgroundColor: pCfg.light,
                borderRadius: T.r4,
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: pCfg.border,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
              }}
            >
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: pCfg.dot,
                }}
              />
              <Text
                style={{ fontSize: 10, color: pCfg.color, fontWeight: "600" }}
              >
                {pCfg.label}
              </Text>
            </View>

            {task.deadline && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 3,
                  backgroundColor: isOverdue ? T.dangerLight : T.bgSubtle,
                  borderRadius: T.r4,
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderWidth: 1,
                  borderColor: isOverdue ? T.dangerBorder : T.border,
                }}
              >
                {isOverdue ? (
                  <AlertCircle size={9} color={T.danger} strokeWidth={2} />
                ) : (
                  <Calendar size={9} color={T.text3} strokeWidth={2} />
                )}
                <Text
                  style={{
                    fontSize: 10,
                    color: isOverdue ? T.danger : T.text3,
                    fontWeight: "500",
                  }}
                >
                  {isOverdue ? "Terlambat · " : ""}
                  {task.deadline}
                </Text>
              </View>
            )}

            {task.source === "ai" && (
              <View
                style={{
                  backgroundColor: T.brandLight,
                  borderRadius: T.r4,
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderWidth: 1,
                  borderColor: T.brandBorder,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <Sparkles size={8} color={T.brand} strokeWidth={2} />
                <Text
                  style={{
                    fontSize: 9,
                    color: T.brand,
                    fontWeight: "700",
                    letterSpacing: 0.3,
                  }}
                >
                  AI
                </Text>
              </View>
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={onDelete}
          activeOpacity={0.7}
          style={{
            width: 28,
            height: 28,
            borderRadius: T.r6,
            backgroundColor: T.bgSubtle,
            borderWidth: 1,
            borderColor: T.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={12} color={T.text3} strokeWidth={2.5} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StatsRow({ tasks }: { tasks: Task[] }) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const high = tasks.filter((t) => t.priority === "high" && !t.done).length;
  const pct = total > 0 ? (done / total) * 100 : 0;

  return (
    <View
      style={{
        backgroundColor: T.bg,
        borderRadius: T.r12,
        borderWidth: 1,
        borderColor: T.border,
        padding: 14,
        marginBottom: 14,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
        elevation: 1,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 6,
        }}
      >
        <Text style={{ fontSize: 11, color: T.text2, fontWeight: "600" }}>
          Progress Akademik
        </Text>
        <Text style={{ fontSize: 11, color: T.brand, fontWeight: "700" }}>
          {Math.round(pct)}%
        </Text>
      </View>
      <View
        style={{
          height: 6,
          backgroundColor: T.bgSubtle,
          borderRadius: 4,
          overflow: "hidden",
          marginBottom: 14,
        }}
      >
        <View
          style={{
            height: "100%",
            width: `${pct}%`,
            backgroundColor: T.brand,
            borderRadius: 4,
          }}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        {[
          {
            label: "Total",
            value: total,
            color: T.text1,
            bg: T.bgSubtle,
            border: T.border,
          },
          {
            label: "Selesai",
            value: done,
            color: T.success,
            bg: T.accentLight,
            border: T.accentBorder,
          },
          {
            label: "Prioritas Tinggi",
            value: high,
            color: T.danger,
            bg: T.dangerLight,
            border: T.dangerBorder,
          },
        ].map((s) => (
          <View
            key={s.label}
            style={{
              flex: 1,
              backgroundColor: s.bg,
              borderRadius: T.r10,
              borderWidth: 1,
              borderColor: s.border,
              padding: 11,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: 22,
                fontWeight: "800",
                color: s.color,
                letterSpacing: -0.5,
              }}
            >
              {s.value}
            </Text>
            <Text
              style={{
                fontSize: 10,
                color: T.text3,
                marginTop: 2,
                fontWeight: "500",
              }}
            >
              {s.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function TasksScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [sortBy, setSortBy] = useState<"priority" | "date" | "deadline">(
    "priority",
  );

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(STORAGE_KEY)
        .then((s) => {
          if (s) setTasks(JSON.parse(s));
          else setTasks([]);
        })
        .catch(console.warn);
    }, []),
  );

  const addTask = (
    data: Omit<Task, "id" | "done" | "source" | "createdAt">,
  ) => {
    setTasks((prev) => {
      const updated = [
        {
          ...data,
          id: uid(),
          done: false,
          source: "manual" as const,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ];
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(
        console.warn,
      );
      return updated;
    });
  };

  const toggle = (id: string) => {
    setTasks((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t,
      );
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(
        console.warn,
      );
      return updated;
    });
  };

  const remove = (id: string) => {
    setTasks((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(
        console.warn,
      );
      return updated;
    });
  };

  const clearDone = () => {
    Alert.alert(
      "Hapus Tugas Selesai",
      "Hapus semua tugas yang sudah selesai?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => {
            setTasks((prev) => {
              const updated = prev.filter((t) => !t.done);
              AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(
                console.warn,
              );
              return updated;
            });
          },
        },
      ],
    );
  };

  const filtered = tasks
    .filter((t) =>
      filter === "all" ? true : filter === "done" ? t.done : !t.done,
    )
    .sort((a, b) => {
      if (sortBy === "priority") {
        const order = { high: 0, medium: 1, low: 2 };
        if (a.done !== b.done) return a.done ? 1 : -1;
        return order[a.priority] - order[b.priority];
      }
      if (sortBy === "deadline") {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const doneTasks = tasks.filter((t) => t.done).length;
  const sortLabel =
    sortBy === "priority"
      ? "Prioritas"
      : sortBy === "date"
        ? "Terbaru"
        : "Deadline";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.bgPage }}>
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
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: T.r10,
              backgroundColor: T.brandLight,
              borderWidth: 1,
              borderColor: T.brandBorder,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <BookMarked size={20} color={T.brand} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 17,
                fontWeight: "800",
                color: T.text1,
                letterSpacing: -0.4,
              }}
            >
              Daftar <Text style={{ color: T.brand }}>Tugas</Text>
            </Text>
            <Text style={{ fontSize: 11, color: T.text3, marginTop: 1 }}>
              {tasks.length} tugas · {doneTasks} selesai
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAdd(true)}
            activeOpacity={0.85}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              backgroundColor: T.brand,
              borderRadius: T.r10,
              paddingHorizontal: 14,
              paddingVertical: 9,
            }}
          >
            <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={{ fontSize: 13, color: "#FFFFFF", fontWeight: "700" }}>
              Tambah
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {tasks.length > 0 && <StatsRow tasks={tasks} />}

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <View style={{ flexDirection: "row", gap: 5 }}>
            {(["all", "active", "done"] as FilterType[]).map((f) => {
              const label = { all: "Semua", active: "Aktif", done: "Selesai" }[
                f
              ];
              const active = filter === f;
              return (
                <TouchableOpacity
                  key={f}
                  onPress={() => setFilter(f)}
                  activeOpacity={0.75}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: T.r20,
                    backgroundColor: active ? T.brand : T.bg,
                    borderWidth: 1,
                    borderColor: active ? T.brand : T.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      color: active ? "#FFFFFF" : T.text2,
                      fontWeight: active ? "700" : "500",
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() =>
              setSortBy((p) =>
                p === "priority"
                  ? "date"
                  : p === "date"
                    ? "deadline"
                    : "priority",
              )
            }
            activeOpacity={0.75}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              backgroundColor: T.bg,
              borderWidth: 1,
              borderColor: T.border,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: T.r8,
            }}
          >
            <Filter size={10} color={T.text2} strokeWidth={2} />
            <Text style={{ fontSize: 11, color: T.text2, fontWeight: "600" }}>
              {sortLabel}
            </Text>
          </TouchableOpacity>
        </View>

        {doneTasks > 0 && filter !== "active" && (
          <TouchableOpacity
            onPress={clearDone}
            activeOpacity={0.8}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 7,
              backgroundColor: T.dangerLight,
              borderWidth: 1,
              borderColor: T.dangerBorder,
              borderRadius: T.r8,
              paddingHorizontal: 12,
              paddingVertical: 10,
              marginBottom: 12,
            }}
          >
            <Trash2 size={12} color={T.danger} strokeWidth={2} />
            <Text style={{ fontSize: 12, color: T.danger, fontWeight: "600" }}>
              Hapus {doneTasks} tugas selesai
            </Text>
          </TouchableOpacity>
        )}

        {filtered.length === 0 ? (
          <View
            style={{
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 60,
              gap: 10,
            }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: T.bgSubtle,
                borderWidth: 1,
                borderColor: T.border,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 4,
              }}
            >
              <BookMarked size={24} color={T.text4} strokeWidth={1.5} />
            </View>
            <Text style={{ fontSize: 15, fontWeight: "700", color: T.text1 }}>
              {filter === "done"
                ? "Belum ada tugas selesai"
                : "Tidak ada tugas"}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: T.text3,
                textAlign: "center",
                lineHeight: 20,
                maxWidth: 260,
              }}
            >
              {filter === "all"
                ? "Tap tombol Tambah atau buat to-do dari tab Chat."
                : "Ganti filter untuk melihat tugas lainnya."}
            </Text>
          </View>
        ) : (
          filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={() => toggle(task.id)}
              onDelete={() => remove(task.id)}
            />
          ))
        )}
      </ScrollView>

      <AddModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onAdd={addTask}
      />
    </SafeAreaView>
  );
}
