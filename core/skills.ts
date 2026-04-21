import { ProfileDB, TaskDB } from "./database";
import { registerSkill, SkillContext, SkillResult } from "./SkillsRegistry";

const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => new Date().toISOString();

registerSkill({
  id: "summarize",
  name: "Ringkas Materi",
  description: "Meringkas teks panjang menjadi poin-poin akademik terstruktur",
  triggers: [
    "ringkas",
    "rangkum",
    "rangkuman",
    "ringkasan",
    "summarize",
    "singkat",
    "intisari",
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const jurusan = ctx.userProfile["jurusan"]
      ? ` dalam konteks ${ctx.userProfile["jurusan"]}`
      : "";
    const semester = ctx.userProfile["semester"]
      ? ` semester ${ctx.userProfile["semester"]}`
      : "";
    const response = await ctx.apiCall(
      [
        {
          role: "system",
          content: `Kamu adalah asisten akademik ahli yang membantu mahasiswa Indonesia${jurusan}${semester}. Tugasmu membuat ringkasan yang padat, akurat, dan mudah dipahami untuk keperluan belajar dan ujian.`,
        },
        {
          role: "user",
          content: `Buatkan ringkasan akademik terstruktur dari teks berikut. Pastikan setiap poin benar-benar penting dan tidak ada informasi redundan.

FORMAT OUTPUT (wajib ikuti persis):
JUDUL: [judul singkat dan deskriptif]
INTISARI: [2-3 kalimat yang menangkap esensi utama teks]
POIN KUNCI:
• [poin 1 — spesifik dan actionable]
• [poin 2]
• [poin 3]
• [tambah jika perlu, maks 6 poin]
KATA KUNCI: [5-7 kata kunci penting, pisah koma]
RELEVANSI UJIAN: [1 kalimat tentang hal yang paling sering keluar di ujian dari topik ini]

TEKS:
"${ctx.userMessage}"`,
        },
      ],
      700,
    );
    return { response };
  },
});

registerSkill({
  id: "tasks",
  name: "Kelola Tugas",
  description: "Membuat dan mengelola daftar tugas akademik",
  triggers: [
    "tugas",
    "todo",
    "to-do",
    "kerjakan",
    "deadline",
    "pr",
    "jadikan tugas",
    "buat tugas",
    "daftar tugas",
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const raw = await ctx.apiCall(
      [
        {
          role: "system",
          content: `Kamu adalah asisten manajemen tugas akademik. Tugasmu mengekstrak dan memformulasikan tugas-tugas konkret dari input pengguna. Setiap tugas harus spesifik, terukur, dan dapat diselesaikan.`,
        },
        {
          role: "user",
          content: `Ekstrak daftar tugas konkret dari teks berikut. Aturan:
- Satu tugas per baris, tanpa bullet/nomor
- Mulai dengan kata kerja aktif (Buat, Pelajari, Kerjakan, Baca, dll)
- Spesifik — bukan "belajar matematika" tapi "Kerjakan latihan soal integral hal. 45-50"
- Maksimal 10 tugas
- Urutkan dari yang paling mendesak

TEKS:
"${ctx.userMessage}"`,
        },
      ],
      512,
    );
    const newTasks = raw
      .split("\n")
      .map((t: string) => t.replace(/^[-*•➔→✦0-9.\s]+/, "").trim())
      .filter((t: string) => t.length > 3)
      .map((t: string) => ({
        id: uid(),
        text: t,
        done: false,
        priority: "medium",
        category: "tugas",
        source: "ai",
        created_at: now(),
      }));
    if (!newTasks.length)
      return {
        response:
          "Tidak dapat mengekstrak tugas. Coba ceritakan lebih detail, misalnya: 'Saya perlu mengerjakan laporan praktikum kimia dan belajar untuk ujian statistika minggu depan'.",
      };
    newTasks.forEach((task) => TaskDB.insert(task));
    return {
      response: `✅ ${newTasks.length} tugas berhasil ditambahkan:\n\n${newTasks.map((t, i) => `${i + 1}. ${t.text}`).join("\n")}\n\nCek tab Tugas untuk detailnya!`,
      sideEffect: "tasks_updated",
      data: newTasks,
    };
  },
});

registerSkill({
  id: "quiz",
  name: "Generator Soal",
  description: "Membuat contoh soal ujian lengkap dengan pembahasan",
  triggers: [
    "soal",
    "kuis",
    "quiz",
    "latihan",
    "ujian",
    "contoh soal",
    "buat soal",
    "latihan soal",
    "tes",
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const semester = ctx.userProfile["semester"]
      ? ` Semester ${ctx.userProfile["semester"]}`
      : "";
    const jurusan = ctx.userProfile["jurusan"]
      ? ` jurusan ${ctx.userProfile["jurusan"]}`
      : "";
    const response = await ctx.apiCall(
      [
        {
          role: "system",
          content: `Kamu adalah dosen berpengalaman untuk mahasiswa Indonesia${jurusan}${semester}. Kamu membuat soal yang benar-benar menguji pemahaman konsep, bukan hafalan. Setiap soal harus realistis seperti soal ujian nyata di universitas Indonesia.`,
        },
        {
          role: "user",
          content: `Buatkan 3 soal latihan berkualitas tinggi dengan tingkat kesulitan bertahap.

FORMAT (wajib ikuti persis untuk setiap soal):
---
SOAL [N]: [pertanyaan yang jelas dan tidak ambigu]
TINGKAT: [Mudah / Sedang / Sulit]
PETUNJUK: [hint singkat jika soal sulit, boleh dikosongkan untuk soal mudah]
PEMBAHASAN:
[langkah-langkah penyelesaian yang runtut dan mudah diikuti]
JAWABAN AKHIR: [jawaban final yang jelas]
---

Soal 1 = Mudah (uji pemahaman dasar)
Soal 2 = Sedang (aplikasi konsep)
Soal 3 = Sulit (analisis/evaluasi)

TOPIK:
"${ctx.userMessage}"`,
        },
      ],
      1200,
    );
    return { response };
  },
});

registerSkill({
  id: "explain",
  name: "Jelaskan Konsep",
  description: "Menjelaskan konsep akademik dengan analogi yang mudah dipahami",
  triggers: [
    "jelaskan",
    "apa itu",
    "maksud",
    "pengertian",
    "definisi",
    "explain",
    "arti",
    "artinya",
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const jurusan = ctx.userProfile["jurusan"]
      ? ` untuk mahasiswa ${ctx.userProfile["jurusan"]}`
      : "";
    const semester = ctx.userProfile["semester"]
      ? ` semester ${ctx.userProfile["semester"]}`
      : "";
    const response = await ctx.apiCall(
      [
        {
          role: "system",
          content: `Kamu adalah tutor akademik terbaik${jurusan}${semester} di Indonesia. Kamu ahli menjelaskan konsep sulit menjadi mudah dipahami menggunakan bahasa sehari-hari, analogi yang relatable, dan contoh nyata dari kehidupan mahasiswa Indonesia.`,
        },
        {
          role: "user",
          content: `Jelaskan konsep berikut secara mendalam dan mudah dipahami${jurusan}.

📌 DEFINISI FORMAL:
[definisi akademik yang tepat dan singkat]

🔍 ANALOGI SEDERHANA:
[analogi dari kehidupan sehari-hari yang relatable untuk mahasiswa Indonesia]

📚 PENJELASAN MENDALAM:
[penjelasan detail dengan sub-poin jika perlu, maksimal 4 paragraf]

✅ CONTOH KONKRET:
[minimal 2 contoh nyata/aplikasi praktis]

⚠️ KESALAHAN UMUM:
[miskonsepsi yang sering terjadi dan cara menghindarinya]

❓ CEK PEMAHAMAN:
[1 pertanyaan reflektif untuk memastikan pengguna benar-benar paham]

KONSEP:
"${ctx.userMessage}"`,
        },
      ],
      1000,
    );
    return { response };
  },
});

registerSkill({
  id: "schedule",
  name: "Jadwal Belajar",
  description: "Membantu merencanakan jadwal dan manajemen waktu belajar",
  triggers: [
    "jadwal",
    "schedule",
    "rencana belajar",
    "study plan",
    "bagi waktu",
    "manajemen waktu",
    "agenda",
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const nama = ctx.userProfile["nama"] ?? "kamu";
    const jurusan = ctx.userProfile["jurusan"]
      ? ` (${ctx.userProfile["jurusan"]})`
      : "";
    const semester = ctx.userProfile["semester"]
      ? ` Semester ${ctx.userProfile["semester"]}`
      : "";
    const response = await ctx.apiCall(
      [
        {
          role: "system",
          content: `Kamu adalah konselor akademik berpengalaman yang membantu mahasiswa Indonesia${jurusan}${semester} merancang jadwal belajar yang realistis, efektif, dan tidak membuat burnout. Kamu memahami ritme kehidupan mahasiswa Indonesia.`,
        },
        {
          role: "user",
          content: `Buatkan rencana belajar yang realistis dan efektif untuk ${nama}${jurusan}${semester}.

📅 JADWAL MINGGUAN:
[Hari] | [Waktu] | [Mata Kuliah/Topik] | [Durasi] | [Target]
(buat dalam format tabel atau list yang rapi, minimal 5 hari)

🎯 TARGET HARIAN:
[target konkret yang bisa dicapai per hari]

⏱️ TEKNIK BELAJAR YANG DISARANKAN:
[sebutkan teknik spesifik seperti Pomodoro, Feynman, dll beserta cara penerapannya]

🔋 MANAJEMEN ENERGI:
[kapan waktu terbaik untuk materi sulit vs ringan, dan pentingnya istirahat]

💡 TIPS KHUSUS:
[2-3 tips spesifik berdasarkan kebutuhan yang disebutkan]

Kebutuhan ${nama}:
"${ctx.userMessage}"`,
        },
      ],
      1000,
    );
    return { response, sideEffect: "tasks_updated" };
  },
});

registerSkill({
  id: "reference",
  name: "Cari Referensi",
  description: "Merekomendasikan sumber belajar dan referensi akademik",
  triggers: [
    "referensi",
    "sumber",
    "buku",
    "jurnal",
    "cari",
    "rekomendasi",
    "resource",
    "bahan",
    "pustaka",
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const jurusan = ctx.userProfile["jurusan"]
      ? ` untuk mahasiswa ${ctx.userProfile["jurusan"]}`
      : "";
    const response = await ctx.apiCall(
      [
        {
          role: "system",
          content: `Kamu adalah pustakawan akademik dan kurator konten pendidikan${jurusan} di Indonesia. Kamu merekomendasikan sumber belajar yang benar-benar berkualitas, mudah diakses mahasiswa Indonesia, dan relevan dengan kurikulum perguruan tinggi Indonesia.`,
        },
        {
          role: "user",
          content: `Rekomendasikan sumber belajar terbaik dan terpercaya${jurusan} untuk topik berikut.

📚 BUKU TEKS UTAMA:
1. [Judul Lengkap] — [Penulis] ([Tahun Terbit])
   Mengapa: [alasan spesifik kenapa buku ini bagus untuk topik ini]
   Bab relevan: [bab/halaman yang paling relevan jika tahu]

(ulangi untuk 2-3 buku)

🌐 SUMBER ONLINE GRATIS:
• [Nama Platform/Website] — [URL jika tahu] — [apa yang bisa dipelajari di sini]
(minimal 3 sumber, prioritaskan yang bisa diakses gratis di Indonesia)

🎥 VIDEO & KURSUS:
• [Channel YouTube / Platform Kursus] — [judul video/kursus spesifik jika ada]

📄 JURNAL & PAPER (jika relevan):
• [Nama jurnal atau database seperti Google Scholar, Semantic Scholar, dll]

🎯 STRATEGI BELAJAR UNTUK TOPIK INI:
[urutan belajar yang disarankan dan berapa lama yang dibutuhkan]

TOPIK:
"${ctx.userMessage}"`,
        },
      ],
      1000,
    );
    return { response };
  },
});

registerSkill({
  id: "profile",
  name: "Profil Pengguna",
  description: "Menyimpan dan mengupdate informasi profil akademik pengguna",
  triggers: [
    "profil saya",
    "nama saya",
    "jurusan saya",
    "semester saya",
    "simpan profil",
    "perkenalkan",
  ],
  patterns: [
    /perkenalkan/i,
    /simpan profil/i,
    /profil saya/i,
    /nama saya (siapa|apa)/i,
    /siapa nama saya/i,
  ],
  execute: async (ctx: SkillContext): Promise<SkillResult> => {
    const msg = ctx.userMessage;

    const isAsking =
      /nama saya (siapa|apa)\??/i.test(msg) ||
      /siapa nama saya/i.test(msg) ||
      /apa (nama|jurusan|semester) saya/i.test(msg) ||
      /profil saya/i.test(msg) ||
      /lihat profil/i.test(msg);

    if (isAsking) {
      const profile = ctx.userProfile;
      if (!Object.keys(profile).length) {
        return {
          response: `Belum ada profil tersimpan. Perkenalkan dirimu dulu, misalnya:\n\n💬 "Nama saya Kevin, jurusan saya Teknik Informatika, semester saya 4"`,
        };
      }
      return {
        response: `📋 Profil akademikmu:\n\n${Object.entries(profile)
          .map(([k, v]) => `• ${k.charAt(0).toUpperCase() + k.slice(1)}: ${v}`)
          .join("\n")}\n\nMau update? Ketik misalnya "nama saya [nama baru]"`,
      };
    }

    const namaMatch = msg.match(
      /nama (?:saya|ku) (?:adalah |ialah )?([A-Za-z][A-Za-z\s]{0,30}?)(?:\s*[,.]|\s*jurusan|\s*semester|$)/i,
    );
    const jurusanMatch = msg.match(
      /jurusan (?:saya|ku) (?:adalah |ialah )?([A-Za-z][A-Za-z\s]{0,40}?)(?:\s*[,.]|\s*nama|\s*semester|$)/i,
    );
    const semesterMatch = msg.match(
      /semester (?:saya|ku) (?:adalah |ialah )?(\d{1,2})/i,
    );

    const updates: string[] = [];

    if (namaMatch) {
      const nama = namaMatch[1].trim();
      const kataAbai = ["siapa", "apa", "mana", "berapa"];
      if (!kataAbai.includes(nama.toLowerCase()) && nama.length > 1) {
        ProfileDB.set("nama", nama);
        updates.push(`Nama: ${nama}`);
      }
    }
    if (jurusanMatch) {
      const jurusan = jurusanMatch[1].trim();
      if (jurusan.length > 1) {
        ProfileDB.set("jurusan", jurusan);
        updates.push(`Jurusan: ${jurusan}`);
      }
    }
    if (semesterMatch) {
      ProfileDB.set("semester", semesterMatch[1]);
      updates.push(`Semester: ${semesterMatch[1]}`);
    }

    if (updates.length > 0) {
      return {
        response: `✅ Profil tersimpan!\n\n${updates.join("\n")}\n\nSekarang saya akan menyesuaikan semua jawaban dengan profilmu. Coba tanya apa saja!`,
        sideEffect: "profile_updated",
      };
    }

    const profile = ctx.userProfile;
    if (!Object.keys(profile).length) {
      return {
        response: `Belum ada profil tersimpan. Perkenalkan dirimu, misalnya:\n\n💬 "Nama saya Kevin, jurusan saya Teknik Informatika, semester saya 4"\n\nDengan profil, jawaban saya akan lebih relevan untukmu!`,
      };
    }
    return {
      response: `📋 Profil akademikmu:\n\n${Object.entries(profile)
        .map(([k, v]) => `• ${k.charAt(0).toUpperCase() + k.slice(1)}: ${v}`)
        .join("\n")}\n\nMau update? Ketik misalnya "nama saya [nama baru]"`,
    };
  },
});
