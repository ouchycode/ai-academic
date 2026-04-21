import axios from "axios";
import Constants from "expo-constants";
import {
  Clock,
  NotebookPen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { T } from "../../constants/theme";
import { NoteDB, NoteRow } from "../../core/database";

const GROQ_API_KEY = Constants.expoConfig?.extra?.groqKey;
const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const SUMMARIZE_PROMPT = (text: string) =>
  `Buatkan ringkasan akademik terstruktur.\n\nFORMAT:\nJUDUL: [judul]\nINTISARI: [2-3 kalimat]\nPOIN KUNCI:\n• [poin]\nKATA KUNCI: [5 kata kunci]\n\nTEKS:\n"${text}"`;

export type Note = NoteRow & { tags: string };
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => new Date().toISOString();

const NOTE_COLORS = [
  "#8C1D40",
  "#2274A5",
  "#D78114",
  "#40916C",
  "#32828C",
  "#6B4FC8",
];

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

function NoteEditor({
  visible,
  note,
  onClose,
  onSave,
}: {
  visible: boolean;
  note: Note | null;
  onClose: () => void;
  onSave: (n: Note) => void;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subject, setSubject] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [color, setColor] = useState(NOTE_COLORS[0]);
  const [summary, setSummary] = useState<string | undefined>();
  const [sumLoading, setSumLoading] = useState(false);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setSubject(note.subject);
      setTags(JSON.parse(note.tags || "[]"));
      setColor(note.color);
      setSummary(note.summary ?? undefined);
    } else {
      setTitle("");
      setContent("");
      setSubject("");
      setTags([]);
      setColor(NOTE_COLORS[0]);
      setSummary(undefined);
    }
    setTagInput("");
  }, [note, visible]);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((p) => [...p, t]);
    setTagInput("");
  };

  const generateSummary = async () => {
    if (!content.trim() || sumLoading) return;
    setSumLoading(true);
    try {
      const res = await axios.post(
        GROQ_API_URL,
        {
          model: GROQ_MODEL,
          max_tokens: 600,
          messages: [{ role: "user", content: SUMMARIZE_PROMPT(content) }],
        },
        {
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        },
      );
      setSummary(res.data.choices?.[0]?.message?.content ?? "");
    } catch {
      Alert.alert("Error", "Gagal membuat ringkasan.");
    } finally {
      setSumLoading(false);
    }
  };

  const save = () => {
    if (!title.trim() || !content.trim()) return;
    const n: Note = {
      id: note?.id ?? uid(),
      title: title.trim(),
      content: content.trim(),
      summary: summary ?? null,
      tags: JSON.stringify(tags),
      subject: subject.trim() || "Umum",
      color,
      created_at: note?.created_at ?? now(),
      updated_at: now(),
    };
    NoteDB.upsert(n);
    onSave(n);
    onClose();
  };

  const canSave = title.trim() && content.trim();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: T.bg1 }}>
        <View
          style={{
            backgroundColor: T.bg0,
            borderBottomWidth: 1,
            borderBottomColor: T.border1,
            paddingHorizontal: 16,
            paddingVertical: 13,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <TouchableOpacity
            onPress={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: T.r8,
              backgroundColor: T.bg1,
              borderWidth: 1,
              borderColor: T.border1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={16} color={T.text2} strokeWidth={2} />
          </TouchableOpacity>
          <Text
            style={{ flex: 1, fontSize: 15, fontWeight: "700", color: T.text1 }}
          >
            {note ? "Edit Catatan" : "Catatan Baru"}
          </Text>
          <TouchableOpacity
            onPress={save}
            disabled={!canSave}
            activeOpacity={0.85}
            style={{
              backgroundColor: canSave ? T.brand : T.bg2,
              borderRadius: T.r8,
              paddingHorizontal: 16,
              paddingVertical: 9,
              borderWidth: 1,
              borderColor: canSave ? T.brand : T.border1,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: canSave ? "#FFFFFF" : T.text3,
              }}
            >
              Simpan
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, gap: 18 }}
          showsVerticalScrollIndicator={false}
        >
          <View>
            <SectionLabel text="Warna catatan" />
            <View style={{ flexDirection: "row", gap: 10 }}>
              {NOTE_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setColor(c)}
                  activeOpacity={0.8}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: c,
                    borderWidth: color === c ? 2.5 : 1.5,
                    borderColor: color === c ? T.text1 : "transparent",
                    transform: [{ scale: color === c ? 1.15 : 1 }],
                  }}
                />
              ))}
            </View>
          </View>

          <View>
            <SectionLabel text="Judul *" />
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Judul catatan..."
              placeholderTextColor={T.text3}
              style={{
                backgroundColor: T.bg1,
                borderWidth: 1,
                borderColor: title.trim() ? T.brand : T.border1,
                borderRadius: T.r10,
                padding: 12,
                fontSize: 16,
                color: T.text1,
                fontWeight: "700",
              }}
            />
          </View>

          <View>
            <SectionLabel text="Mata kuliah" />
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Contoh: Statistika, Pemrograman Web..."
              placeholderTextColor={T.text3}
              style={{
                backgroundColor: T.bg1,
                borderWidth: 1,
                borderColor: T.border1,
                borderRadius: T.r10,
                padding: 12,
                fontSize: 14,
                color: T.text1,
              }}
            />
          </View>

          <View>
            <SectionLabel text="Isi catatan *" />
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder="Tulis materi, ringkasan kuliah, atau poin-poin penting..."
              placeholderTextColor={T.text3}
              multiline
              style={{
                backgroundColor: T.bg1,
                borderWidth: 1,
                borderColor: content.trim() ? T.brand : T.border1,
                borderRadius: T.r10,
                padding: 12,
                fontSize: 14,
                color: T.text1,
                lineHeight: 22,
                minHeight: 160,
              }}
            />
          </View>

          <View>
            <SectionLabel text="Tags" />
            {tags.length > 0 && (
              <View
                style={{
                  flexDirection: "row",
                  gap: 6,
                  marginBottom: 8,
                  flexWrap: "wrap",
                }}
              >
                {tags.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    onPress={() => setTags((p) => p.filter((t) => t !== tag))}
                    activeOpacity={0.75}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      backgroundColor: T.brandSubtle,
                      borderWidth: 1,
                      borderColor: T.brandBorder,
                      borderRadius: T.r20,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        color: T.brand,
                        fontWeight: "600",
                      }}
                    >
                      #{tag}
                    </Text>
                    <X size={9} color={T.brand} strokeWidth={2.5} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={tagInput}
                onChangeText={setTagInput}
                placeholder="Tambah tag..."
                placeholderTextColor={T.text3}
                onSubmitEditing={addTag}
                returnKeyType="done"
                style={{
                  flex: 1,
                  backgroundColor: T.bg1,
                  borderWidth: 1,
                  borderColor: T.border1,
                  borderRadius: T.r8,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  fontSize: 13,
                  color: T.text1,
                }}
              />
              <TouchableOpacity
                onPress={addTag}
                activeOpacity={0.75}
                style={{
                  backgroundColor: T.bg1,
                  borderWidth: 1,
                  borderColor: T.border1,
                  borderRadius: T.r8,
                  paddingHorizontal: 16,
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 18, color: T.text2, lineHeight: 22 }}>
                  +
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View>
            <TouchableOpacity
              onPress={generateSummary}
              disabled={!content.trim() || sumLoading}
              activeOpacity={0.8}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
                backgroundColor: content.trim() ? T.accentSubtle : T.bg1,
                borderWidth: 1,
                borderColor: content.trim() ? T.accentBorder : T.border1,
                borderRadius: T.r10,
                paddingVertical: 13,
              }}
            >
              {sumLoading ? (
                <ActivityIndicator size="small" color={T.accent} />
              ) : (
                <Sparkles
                  size={14}
                  color={content.trim() ? T.accent : T.text3}
                  strokeWidth={2}
                />
              )}
              <Text
                style={{
                  color: content.trim() ? T.accent : T.text3,
                  fontSize: 13,
                  fontWeight: "700",
                }}
              >
                {sumLoading ? "Membuat ringkasan..." : "Ringkas dengan AI"}
              </Text>
            </TouchableOpacity>
            {summary && (
              <View
                style={{
                  marginTop: 10,
                  backgroundColor: T.accentSubtle,
                  borderWidth: 1,
                  borderColor: T.accentBorder,
                  borderRadius: T.r10,
                  padding: 14,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    marginBottom: 8,
                  }}
                >
                  <Sparkles size={11} color={T.accent} strokeWidth={2} />
                  <Text
                    style={{
                      fontSize: 10,
                      color: T.accent,
                      fontWeight: "700",
                      letterSpacing: 0.5,
                    }}
                  >
                    Ringkasan AI
                  </Text>
                </View>
                <Text style={{ fontSize: 13, color: T.text1, lineHeight: 21 }}>
                  {summary}
                </Text>
              </View>
            )}
          </View>
          <View style={{ height: 8 }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function NoteCard({
  note,
  onPress,
  onDelete,
}: {
  note: Note;
  onPress: () => void;
  onDelete: () => void;
}) {
  const tags: string[] = JSON.parse(note.tags || "[]");
  const dateStr = new Date(note.updated_at).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const hasSummary = !!note.summary;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        backgroundColor: T.bg0,
        borderRadius: T.r12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: T.border1,
        overflow: "hidden",
      }}
    >
      <View style={{ height: 3, backgroundColor: note.color }} />
      <View style={{ padding: 14 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            marginBottom: 6,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: T.text1,
                letterSpacing: -0.2,
              }}
              numberOfLines={1}
            >
              {note.title}
            </Text>
            {note.subject !== "Umum" && (
              <Text style={{ fontSize: 11, color: T.text3, marginTop: 2 }}>
                {note.subject}
              </Text>
            )}
          </View>
          <TouchableOpacity
            onPress={onDelete}
            activeOpacity={0.7}
            style={{
              width: 28,
              height: 28,
              borderRadius: T.r6,
              backgroundColor: T.bg1,
              borderWidth: 1,
              borderColor: T.border1,
              alignItems: "center",
              justifyContent: "center",
              marginLeft: 8,
            }}
          >
            <Trash2 size={12} color={T.text3} strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <Text
          style={{ fontSize: 12.5, color: T.text2, lineHeight: 19 }}
          numberOfLines={2}
        >
          {hasSummary
            ? note.summary!.split("\n")[0].replace(/^(JUDUL:|INTISARI:)\s*/, "")
            : note.content}
        </Text>
        {tags.length > 0 && (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 5,
              marginTop: 10,
            }}
          >
            {tags.slice(0, 3).map((tag) => (
              <View
                key={tag}
                style={{
                  backgroundColor: T.brandSubtle,
                  borderRadius: T.r4,
                  paddingHorizontal: 7,
                  paddingVertical: 3,
                  borderWidth: 1,
                  borderColor: T.brandBorder,
                }}
              >
                <Text
                  style={{ fontSize: 10, color: T.brand, fontWeight: "500" }}
                >
                  #{tag}
                </Text>
              </View>
            ))}
            {tags.length > 3 && (
              <Text
                style={{ fontSize: 10, color: T.text3, alignSelf: "center" }}
              >
                +{tags.length - 3}
              </Text>
            )}
          </View>
        )}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 10,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: T.border1,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Clock size={10} color={T.text3} strokeWidth={2} />
            <Text style={{ fontSize: 10, color: T.text3 }}>{dateStr}</Text>
          </View>
          {hasSummary && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 3,
                backgroundColor: T.accentSubtle,
                borderRadius: T.r4,
                paddingHorizontal: 6,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: T.accentBorder,
              }}
            >
              <Sparkles size={9} color={T.accent} strokeWidth={2} />
              <Text style={{ fontSize: 9, color: T.accent, fontWeight: "700" }}>
                AI
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setNotes(NoteDB.getAll() as Note[]);
  }, []);

  const saveNote = (n: Note) =>
    setNotes((p) => {
      const idx = p.findIndex((x) => x.id === n.id);
      if (idx >= 0) {
        const c = [...p];
        c[idx] = n;
        return c;
      }
      return [n, ...p];
    });
  const deleteNote = (id: string) =>
    Alert.alert("Hapus Catatan", "Catatan akan dihapus permanen.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          NoteDB.delete(id);
          setNotes((p) => p.filter((n) => n.id !== id));
        },
      },
    ]);

  const openNew = () => {
    setEditNote(null);
    setShowEditor(true);
  };
  const openEdit = (n: Note) => {
    setEditNote(n);
    setShowEditor(true);
  };

  const filtered = notes.filter((n) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const tags: string[] = JSON.parse(n.tags || "[]");
    return (
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      n.subject.toLowerCase().includes(q) ||
      tags.some((t) => t.includes(q))
    );
  });

  const subjects = [...new Set(filtered.map((n) => n.subject))];
  const aiCount = notes.filter((n) => n.summary).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.bg1 }}>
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
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: T.r10,
              backgroundColor: T.brandSubtle,
              borderWidth: 1,
              borderColor: T.brandBorder,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <NotebookPen size={20} color={T.brand} strokeWidth={2} />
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
              Catatan <Text style={{ color: T.brand }}>Materi</Text>
            </Text>
            <Text style={{ fontSize: 11, color: T.text3, marginTop: 1 }}>
              {notes.length} catatan · {aiCount} diringkas AI
            </Text>
          </View>
          <TouchableOpacity
            onPress={openNew}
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
              Baru
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: T.bg0,
            borderWidth: 1,
            borderColor: T.border1,
            borderRadius: T.r10,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <Search size={14} color={T.text3} strokeWidth={2} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cari catatan, mata kuliah, atau tag..."
            placeholderTextColor={T.text3}
            style={{ flex: 1, fontSize: 14, color: T.text1 }}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")} activeOpacity={0.7}>
              <X size={14} color={T.text3} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingTop: 10,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {notes.length === 0 ? (
          <View
            style={{
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 60,
              gap: 12,
            }}
          >
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                backgroundColor: T.brandSubtle,
                borderWidth: 1,
                borderColor: T.brandBorder,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <NotebookPen size={32} color={T.brand} strokeWidth={1.8} />
            </View>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "800",
                color: T.text1,
                letterSpacing: -0.3,
              }}
            >
              Belum ada catatan
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: T.text2,
                textAlign: "center",
                lineHeight: 20,
                maxWidth: 270,
              }}
            >
              Simpan materi kuliah dan biarkan AI meringkasnya otomatis untukmu.
            </Text>
            <TouchableOpacity
              onPress={openNew}
              activeOpacity={0.85}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 7,
                backgroundColor: T.brand,
                borderRadius: T.r12,
                paddingHorizontal: 20,
                paddingVertical: 12,
                marginTop: 4,
              }}
            >
              <Plus size={15} color="#FFFFFF" strokeWidth={2.5} />
              <Text
                style={{ fontSize: 14, color: "#FFFFFF", fontWeight: "700" }}
              >
                Buat catatan pertama
              </Text>
            </TouchableOpacity>
          </View>
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: "center", paddingVertical: 40, gap: 10 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: T.bg2,
                borderWidth: 1,
                borderColor: T.border1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Search size={20} color={T.text3} strokeWidth={1.5} />
            </View>
            <Text style={{ fontSize: 14, fontWeight: "600", color: T.text1 }}>
              Tidak ada catatan ditemukan
            </Text>
            <Text style={{ fontSize: 13, color: T.text3 }}>
              Coba kata kunci lain
            </Text>
          </View>
        ) : (
          subjects.map((subject) => (
            <View key={subject} style={{ marginBottom: 4 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 10,
                  marginTop: 4,
                }}
              >
                <View
                  style={{
                    width: 3,
                    height: 14,
                    borderRadius: 2,
                    backgroundColor: T.brand,
                  }}
                />
                <Text
                  style={{
                    fontSize: 11,
                    color: T.text2,
                    fontWeight: "700",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                  }}
                >
                  {subject}
                </Text>
                <View
                  style={{ flex: 1, height: 1, backgroundColor: T.border1 }}
                />
                <Text style={{ fontSize: 10, color: T.text3 }}>
                  {filtered.filter((n) => n.subject === subject).length}
                </Text>
              </View>
              {filtered
                .filter((n) => n.subject === subject)
                .map((n) => (
                  <NoteCard
                    key={n.id}
                    note={n}
                    onPress={() => openEdit(n)}
                    onDelete={() => deleteNote(n.id)}
                  />
                ))}
            </View>
          ))
        )}
      </ScrollView>

      <NoteEditor
        visible={showEditor}
        note={editNote}
        onClose={() => setShowEditor(false)}
        onSave={saveNote}
      />
    </SafeAreaView>
  );
}
