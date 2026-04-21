import "dotenv/config";

export default {
  expo: {
    name: "ai-assistant",
    slug: "ai-assistant",
    scheme: "aiassistant",

    plugins: ["expo-sqlite"],

    extra: {
      groqKey: process.env.GROQ_API_KEY,
      openclawToken: process.env.OPENCLAW_TOKEN,
    },
  },
};
