import axios from "axios";
import Constants from "expo-constants";
import { ProfileDB } from "./database";
import "./skills";
import {
  detectSkill,
  getAllSkills,
  getSkill,
  loadSkillMemory,
  SkillResult,
} from "./SkillsRegistry";

const GROQ_API_KEY = Constants.expoConfig?.extra?.groqKey;
const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = `Kamu adalah JARVIS — agen AI akademik otonom untuk mahasiswa Indonesia.

IDENTITAS:
- Nama: JARVIS Academic Agent
- Peran: Agen yang bertindak, bukan sekadar menjawab
- Gaya: Profesional seperti dosen, hangat seperti kakak senior

PRINSIP:
1. Proaktif — lakukan sesuatu jika bisa, jangan hanya jelaskan
2. Gunakan konteks percakapan dan profil pengguna
3. Adaptasi dengan jurusan dan semester pengguna
4. Selalu akhiri dengan saran tindak lanjut yang relevan

FORMAT: Bahasa Indonesia formal tapi hangat. Emoji sesekali untuk keterbacaan.`;

async function callGroq(
  messages: { role: string; content: string }[],
  maxTokens = 1000,
): Promise<string> {
  const res = await axios.post(
    GROQ_API_URL,
    { model: GROQ_MODEL, max_tokens: maxTokens, messages },
    {
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
    },
  );
  return (
    res.data.choices?.[0]?.message?.content ??
    "Maaf, tidak dapat merespons saat ini."
  );
}

export type AgentMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

export type AgentResponse = {
  text: string;
  skillUsed: string;
  sideEffect?: SkillResult["sideEffect"];
  data?: any;
};

export async function runAgent(
  userMessage: string,
  history: AgentMessage[],
): Promise<AgentResponse> {
  const skillId = detectSkill(userMessage);
  const userProfile = ProfileDB.getAll();

  if (skillId !== "chat") {
    const skill = getSkill(skillId);
    if (skill) {
      const result = await skill.execute({
        userMessage,
        userProfile,
        skillMemory: loadSkillMemory(skillId),
        apiCall: callGroq,
      });
      return {
        text: result.response,
        skillUsed: skillId,
        sideEffect: result.sideEffect,
        data: result.data,
      };
    }
  }

  const profileCtx =
    Object.keys(userProfile).length > 0
      ? `\n\nKonteks pengguna: ${JSON.stringify(userProfile)}`
      : "";

  const response = await callGroq(
    [
      { role: "system", content: SYSTEM_PROMPT + profileCtx },
      ...history.slice(-10),
      { role: "user", content: userMessage },
    ],
    1200,
  );

  return { text: response, skillUsed: "chat" };
}

export const getAvailableSkills = () =>
  getAllSkills().map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
  }));
