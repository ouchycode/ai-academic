import "dotenv/config";

export default {
  expo: {
    name: "ai-assistant",
    slug: "ai-assistant",
    scheme: "aiassistant",

    extra: {
      groqKey: process.env.GROQ_API_KEY,
    },
  },
};
