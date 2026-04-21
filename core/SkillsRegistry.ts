import { SkillMemoryDB } from "./database";

export type SkillContext = {
  userMessage: string;
  userProfile: Record<string, string>;
  skillMemory: Record<string, string>;
  apiCall: (
    messages: { role: string; content: string }[],
    maxTokens?: number,
  ) => Promise<string>;
};

export type SkillResult = {
  response: string;
  sideEffect?: "tasks_updated" | "notes_updated" | "profile_updated";
  data?: any;
};

export type Skill = {
  id: string;
  name: string;
  description: string;
  triggers: string[];
  // Opsional: pola regex prioritas tinggi — jika cocok, langsung pilih skill ini
  patterns?: RegExp[];
  execute: (ctx: SkillContext) => Promise<SkillResult>;
};

const registry = new Map<string, Skill>();

export const registerSkill = (skill: Skill) => registry.set(skill.id, skill);
export const getSkill = (id: string) => registry.get(id);
export const getAllSkills = () => Array.from(registry.values());

/**
 * Deteksi skill dengan sistem scoring berlapis:
 * 1. Cek pola regex prioritas tinggi (exact intent) → langsung return
 * 2. Hitung skor trigger: kata di awal kalimat bobotnya 2x
 * 3. Skor tertinggi menang, tie-break ke skill yang terdaftar lebih dulu
 */
export function detectSkill(message: string): string {
  const lower = message.toLowerCase().trim();

  // Tahap 1: cek regex patterns (high-confidence intent)
  for (const skill of registry.values()) {
    if (skill.patterns?.some((p) => p.test(lower))) {
      return skill.id;
    }
  }

  // Tahap 2: scoring berbasis trigger dengan bobot posisi
  const words = lower.split(/\s+/);
  const firstThreeWords = words.slice(0, 3).join(" ");

  const scores: Record<string, number> = {};

  for (const skill of registry.values()) {
    let score = 0;
    for (const trigger of skill.triggers) {
      if (lower.includes(trigger)) {
        // Trigger di awal kalimat → bobot lebih tinggi (kemungkinan intent utama)
        score += firstThreeWords.includes(trigger) ? 2 : 1;
      }
    }
    if (score > 0) scores[skill.id] = score;
  }

  if (!Object.keys(scores).length) return "chat";

  // Kembalikan skill dengan skor tertinggi
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

export const saveSkillMemory = (skillId: string, key: string, value: string) =>
  SkillMemoryDB.set(skillId, key, value);

export const loadSkillMemory = (skillId: string) =>
  SkillMemoryDB.getAll(skillId);
