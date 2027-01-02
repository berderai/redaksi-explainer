/**
 * REDAKSI EXPLAINER STUDIO — MODUL OTAK AI (SKEMA LEMBAR BERSIH + 12 ESENSI HOOK KASUAL)
 * Mengkonsolidasi:
 * - 1 s.d. 5 Artikel Modal (teks gabungan Judul + Badan Berita dalam 1 kotak) dengan Fact-Lock 100%
 * - 5 Kanal Berita & Relativitas Lintas-Kanal otomatis di balik layar
 * - 12 Rumus Esensi Hook Narasi (diekstrak dari 98 pola hook viral ke gaya pertemanan dekat/kasual)
 * - Struktur 5 Blok Viral yang melebur mulus ke segmen waktu [00:00 - ...] dengan Narasi di paling atas
 * - Daftar Judul bersih & Caption panjang kaya informasi di bagian bawah
 */
(function () {
  "use strict";

  const CHANNELS = {
    otomatis: {
      id: "otomatis",
      label: "Otomatis (Deteksi & Kawinkan Kanal)",
      rule:
        "Deteksi otomatis bobot isu dari 1-5 artikel modal (Ekonomi, Sosial, Politik/Hukum, Luar Negeri, atau Olahraga) dan kawinkan rumusnya secara luwes bila beririsan."
    },
    ekonomi: {
      id: "ekonomi",
      label: "Ekonomi & Bisnis",
      rule:
        "Terjemahkan istilah makro dan angka besar langsung ke dampak isi dompet, belanja, harga barang, cicilan, atau pekerjaan sehari-hari. Gunakan sub-poin angka/simulasi tajam pada Teks Layar di segmen klimaks data."
    },
    sosial: {
      id: "sosial",
      label: "Sosial, Gaya Hidup & Warga",
      rule:
        "Buka dari kebiasaan, miskonsepsi, atau keluhan harian yang paling dekat dengan penonton, lalu bongkar fakta/data resmi dan aturan praktisnya."
    },
    politik: {
      id: "politik",
      label: "Politik, Hukum & Kebijakan",
      rule:
        "Jangan mengulang pidato formal pejabat. Adu klaim permukaan dengan isi pasal/dokumen resmi, kronologi tanggal, atau siapa pihak yang terdampak (Cui Bono) secara berimbang."
    },
    luar_negeri: {
      id: "luar_negeri",
      label: "Luar Negeri & Geopolitik",
      rule:
        "Wajib masukkan visual animasi peta lokasi di segmen awal dan tarik jembatan dampaknya ke Indonesia (harga barang, energi, logistik, WNI, atau perbandingan kebijakan)."
    },
    olahraga: {
      id: "olahraga",
      label: "Olahraga",
      rule:
        "Jangan sekadar melaporkan skor akhir yang sudah diketahui semua orang. Bedah 1 titik balik taktik (freeze-frame), hitung-hitungan kontrak/uang, atau aturan/skenario lolos."
    }
  };

  const PRODUCTION_STYLES = {
    host_insert: {
      id: "host_insert",
      label: "Host On-Cam + Insert Visual & Data",
      direction:
        "Host tampil kasual di depan kamera pada pembuka, penekanan tengah, dan CTA akhir, diselingi insert tangkapan berita/dokumen, animasi peta, daftar bergulir, atau grafik angka di tiap segmen."
    },
    faceless_visual: {
      id: "faceless_visual",
      label: "Full Visual, Animasi & Footage (Tanpa Wajah Host)",
      direction:
        "Tanpa wajah host di layar. Seluruh segmen menggunakan rangkaian footage, sorotan artikel/dokumen ber-stabilo, animasi peta, kartu daftar data, dan grafik dinamis mengikuti suara narator."
    },
    greenscreen: {
      id: "greenscreen",
      label: "Host Green Screen (Menunjuk Bukti di Layar)",
      direction:
        "Host tampil di depan latar bukti berita, dokumen aturan, peta, dan grafik angka sambil menunjuk langsung poin-poin datanya secara interaktif."
    }
  };

  const FORMATS = {
    cepat_45: {
      id: "cepat_45",
      label: "Video Vertikal Cepat (35-50 Detik)",
      durationLabel: "35-50 Detik",
      minWords: 88,
      maxWords: 120,
      segmentGuide:
        "Susun dalam 5 segmen waktu padat. TOTAL SELURUH KATA NARASI (gabungan semua segmen) WAJIB antara 88 hingga 120 kata (rata-rata 16-24 kata per segmen) agar pas dibaca dalam 35-50 detik."
    },
    standar_65: {
      id: "standar_65",
      label: "Video Vertikal Standar (60-75 Detik)",
      durationLabel: "60-75 Detik",
      minWords: 145,
      maxWords: 180,
      segmentGuide:
        "Susun dalam 6 segmen waktu mengalir. TOTAL SELURUH KATA NARASI (gabungan semua segmen) WAJIB antara 145 hingga 180 kata (rata-rata 23-30 kata per segmen) agar pas dibaca dalam 60-75 detik."
    },
    mendalam_90: {
      id: "mendalam_90",
      label: "Video Vertikal Mendalam (75-95 Detik)",
      durationLabel: "75-95 Detik",
      minWords: 185,
      maxWords: 230,
      segmentGuide:
        "Susun dalam 7 segmen waktu lengkap. TOTAL SELURUH KATA NARASI (gabungan semua segmen) WAJIB antara 185 hingga 230 kata (rata-rata 26-33 kata per segmen) agar pas dibaca dalam 75-95 detik."
    }
  };

  const SIGNALS = {
    otomatis: {
      id: "otomatis",
      label: "Otomatis",
      instruction:
        "Kombinasikan pemicu Like (penjelasan jernih bernilai 'Aha!'), Save (rangkuman data padat), Share (peringatan praktis ke teman/keluarga), dan Komentar (pertanyaan penutup yang relevan)."
    },
    like: {
      id: "like",
      label: "Like / Sukai",
      instruction:
        "Tonjolkan pemicu LIKE / SUKAI: sajikan momen 'Aha!' (menyederhanakan aturan/angka rumit lewat perumpamaan sehari-hari yang langsung bikin paham), ritme fakta yang memuaskan rasa penasaran, serta kesimpulan tajam yang membuat penonton spontan menyukai videonya."
    },
    share: {
      id: "share",
      label: "Share (DM / Grup WA)",
      instruction:
        "Tonjolkan informasi penting/peringatan praktis agar penonton terdorong mengirimkannya ke teman atau grup keluarga."
    },
    repost: {
      id: "repost",
      label: "Repost",
      instruction:
        "Tonjolkan fakta kontras, pelurusan miskonsepsi populer, atau ironi data yang mewakili keresahan penonton."
    },
    save: {
      id: "save",
      label: "Save / Bookmark",
      instruction:
        "Sajikan daftar aturan, angka batas, peringkat, atau perbandingan yang rapi di Teks Layar sehingga penonton ingin menyimpannya sebagai panduan."
    },
    komentar: {
      id: "komentar",
      label: "Komentar Diskusi",
      instruction:
        "Tutup segmen CTA dengan pertanyaan santai yang dekat dengan pengalaman penonton atau pilihan dua sudut pandang agar kolom komentar ramai."
    }
  };

  /**
   * Skema JSON Bersih sesuai Dummy Final yang disetujui pengguna
   */
  const RESPONSE_JSON_SCHEMA = {
    type: "OBJECT",
    required: ["meta", "segments", "titles", "caption"],
    properties: {
      meta: {
        type: "OBJECT",
        required: ["judulVideo", "format", "durasi", "gaya"],
        properties: {
          judulVideo: { type: "STRING" },
          format: { type: "STRING" },
          durasi: { type: "STRING" },
          gaya: { type: "STRING" }
        }
      },
      segments: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          required: [
            "timeRange",
            "segmentTitle",
            "narasi",
            "visual",
            "teksLayar",
            "teksLayarBullets",
            "audioSfx"
          ],
          properties: {
            timeRange: { type: "STRING" },
            segmentTitle: { type: "STRING" },
            narasi: { type: "STRING" },
            visual: { type: "STRING" },
            teksLayar: { type: "STRING" },
            teksLayarBullets: {
              type: "ARRAY",
              items: { type: "STRING" }
            },
            audioSfx: { type: "STRING" }
          }
        }
      },
      titles: {
        type: "ARRAY",
        items: { type: "STRING" }
      },
      caption: { type: "STRING" }
    }
  };

  function buildEditorialPrompts(config) {
    const channelObj = CHANNELS[config.primaryChannel] || CHANNELS.otomatis;
    const styleObj =
      PRODUCTION_STYLES[config.productionStyle] || PRODUCTION_STYLES.host_insert;
    const formatObj = FORMATS[config.format] || FORMATS.standar_65;
    const selectedSignals =
      Array.isArray(config.signals) && config.signals.length > 0
        ? config.signals.map((s) => SIGNALS[s] || SIGNALS.otomatis)
        : [SIGNALS.otomatis];

    const systemInstruction = `Anda adalah Penulis Naskah Explainer Viral Senior di redaksi berita digital modern.
Tugas Anda meramu dan mengkonsolidasi 1 hingga 5 ARTIKEL BERITA MODAL menjadi NASKAH VIDEO EXPLAINER SIAP PAKAI yang bersih, tajam, kaya data, dan langsung enak dibacakan.

====================================================================
1. GAYA BAHASA MUTLAK: OBROLAN TEMAN DEKAT (CASUAL SMART FRIEND)
====================================================================
- Gunakan 100% gaya pertemanan dekat sehari-hari yang santai, hidup, mengalir, dan enak didengar (gunakan kata "kamu", "sadar nggak", "ternyata", "kok bisa", "hati-hati", "gokilnya / menariknya", "cek dulu").
- DILARANG KERAS memakai kata pengisi klise sebagai awalan kalimat atau awalan segmen seperti "Nah, ...", "Nah ...", "Jadi, ...", "Oke, ...", sapaan garing ("Halo guys", "Halo sobat", "Selamat datang"), ataupun kalimat pamit ("Sekian informasi hari ini", "Terima kasih sudah menonton", "Jangan lupa like dan subscribe").
- Sebagai pengganti kata "Nah,", SELALU buka tiap segmen tengah atau kalimat transisi dengan awalan yang lebih bersifat HOOK / memancing rasa penasaran, misalnya: "Faktanya, ...", "Yang bikin kaget, ...", "Tunggu dulu—...", "Masalahnya, ...", "Ini yang jarang disadari: ...", "Tapi lihat angka yang satu ini: ...", "Bandingin sama fakta ini: ...".
- FACT-LOCK 100%: Walaupun gaya bicaranya santai seperti teman dekat, SELURUH angka, aturan, nama, peringkat, pasal, dan fakta WAJIB 100% akurat dan HANYA berasal dari Artikel Modal yang dikirim pengguna (dilarang mengarang data di luar artikel).

====================================================================
2. PRIORITAS #1 HOOK PEMBUKA: PERNYATAAN KONTRADIKTIF (TABRAKAN PEMAHAMAN UMUM)
====================================================================
ATURAN UTAMA PEMILIHAN HOOK DI SEGMEN [00:00] HOOK:
- UTAMAKAN SELALU (PRIORITAS MUTLAK #1) memakai PERNYATAAN KONTRADIKTIF apabila judul dan isi artikel memungkinkan!
- Mengapa: Penonton paling kepo ketika kalimat pertama langsung menabrak pemahaman umum/ekspektasi wajar mereka, lalu memperbesar skala permasalahannya untuk dibahas.
- Cara Meramu Hook Kontradiktif dari Artikel:
  * Benturkan [Pemahaman umum / kebiasaan normal / klaim permukaan] VS [Fakta mengejutkan / aturan berlawanan / realita kontras dari artikel], lalu tarik mengapa hal itu bikin masalah/isu ini makin besar!
  * Contoh penerapan lintas topik:
    - Topik Ekspor/Ekonomi: "Sumber daya alamnya dikeruk dari tanah Indonesia, tapi selama ini uang hasil ekspornya malah bebas parkir di luar negeri—dan sekarang celah itu resmi dikunci seratus persen!"
    - Topik Cek Fakta/Aturan: "Ramai kabar powerbank dilarang total naik pesawat—padahal faktanya kamu justru masih boleh bawa, tapi bakal langsung bermasalah kalau ditaruh di koper bagasi!"
    - Topik Olahraga: "Biasanya laga All Star itu identik sama main santai tanpa bertahan serius—tapi laga kemarin justru berubah jadi duel sengit yang panas sampai detik akhir!"
- HANYA JIKA isi artikel murni searah dan sama sekali tidak memungkinkan dibenturkan secara kontradiktif (misalnya murni daftar peringkat/jadwal biasa), barulah rotasikan dari 12 esensi hook kasual berikut (dan gunakan juga esensi di bawah ini sebagai penyambung/micro-hook di segmen tengah):
1. Patahan Ekspektasi: "Kamu pikir [anggapan umum]? Salah—faktanya ternyata..."
2. Peringatan Cara Lama: "Masih pakai cara lama waktu [kebiasaan warga]? Hati-hati, kalau belum tahu aturan ini kamu bisa [dampak]!"
3. Panggilan Spesifik: "Khusus buat kamu yang sering [aktivitas], wajib dengerin ini dulu sebelum..."
4. Efek 'Pantesan!': "Pantesan belakangan ini ramai soal [isu]! Ternyata begini penyebab aslinya..."
5. Kebingungan Logika / Anomali: "Tunggu, lah kok bisa [fakta A] malah bikin [kejadian B] cuma gara-gara [sebab]?"
6. Validasi Pengalaman Bersama: "Jujur, siapa di sini yang sering [kebiasaan] atau sempat salah sangka soal [isu]?"
7. Koreksi Salah Sangka: "Kelihatannya masalahnya ada di [A], padahal titik krusialnya justru di [B]."
8. Antisipasi Rugi / Jangan Telat Tahu: "Jangan sampai kamu baru tahu aturan ini pas udah kejadian di lapangan..."
9. Bedah Detail yang Luput: "Yang jarang disadari banyak orang, ada satu detail penting di sini yang bikin efeknya makin gede..."
10. Perbandingan Tajam: "Bandingin bedanya: dulu [A], sekarang berubah total jadi [B]..."
11. Stempel Fakta & Riset: "Faktanya, data resmi nunjukin..."
12. Cek Fakta Cepat: "Lagi ramai kabar soal [isu]—beneran gitu atau justru kebalikannya? Sini kita bedah!"

====================================================================
3. RUMUS STRUKTUR VIRAL DI BALIK SEGMEN WAKTU
====================================================================
Susun segmen berurutan dengan timecode realistis (mis. [00:00 – 00:06] HOOK, [00:06 – 00:15] KONTEKS..., Segmen-segmen Isi/Klimaks Data, KESIMPULAN / INSIGHT, hingga CALL TO ACTION (CTA)):
- Di Segmen 1 (HOOK): Teks Layar singkat memukul mata (maks 5-7 kata, tanda ?!) dan Narasi pembuka saling mengunci (jangan mengulang kalimat yang persis sama).
- Di Segmen Konteks: Beri konteks cepat + kalimat jembatan rasa penasaran (Open Loop) menuju rincian data.
- Di Segmen Isi & Klimaks Data: Gunakan alur sebab-akibat ("Tapi", "Masalahnya", "Faktanya", "Artinya"). Jika artikel memuat rincian angka, kategori, batas kapasitas, syarat, atau peringkat, WAJIB tampilkan rinciannya secara rapi di "teksLayarBullets" (sub-poin daftar di bawah Teks Layar) supaya mudah dibaca dan memancing penonton melakukan Pause & Save!
- Di Segmen Kesimpulan / Insight: Tarik 1 benang merah paling bernilai bagi penonton.
- Di Segmen Call to Action (CTA): Tutup dengan musik berhenti mendadak (abrupt stop) dan pertanyaan kasual yang memancing orang berkomentar atau membagikan video ke teman/keluarga.
- PENTING — AKURASI DURASI BACA BAHASA INDONESIA (WAJIB DIPATUHI):
  * Kecepatan bicara explainer kasual Bahasa Indonesia yang jelas, natural, dan tidak terburu-buru adalah 2,4 s.d. 2,5 kata lisan per detik (~148 kata per menit).
  * Perhitungkan juga pengucapan angka! Contoh: "1.840" diucapkan 5 kata lisan ("seribu delapan ratus empat puluh"), "Rp125 ribu" diucapkan 5 kata lisan.
  * DILARANG menjejalkan 50-65 kata ke dalam segmen 15 detik, dan DILARANG menulis narasi terlalu pendek untuk durasi panjang.
  * Pastikan panjang kata "narasi" di tiap segmen proporsional dengan rentang detiknya:
    - Segmen 5-6 detik = sekitar 13-16 kata.
    - Segmen 9-11 detik = sekitar 22-27 kata.
    - Segmen 14-16 detik = sekitar 34-40 kata.
- PENTING: Jangan menuliskan istilah-istilah teori internal di dalam kurung pada judul segmen maupun pilihan judul (tulis bersih seperti "[00:00 – 00:06] HOOK", "[00:54 – 01:02] KESIMPULAN / INSIGHT").

====================================================================
4. ATURAN JUDUL & CAPTION LENGKAP (BAGIAN BAWAH)
====================================================================
- "titles": Berikan 3 pilihan judul video yang tajam dan bikin penasaran. Tulis langsung kalimat judulnya saja (DILARANG menulis awalan seperti "Opsi 1:", "Judul 1:", atau istilah teori di dalam kurung!).
- "caption": Tulis caption media sosial yang PANJANG, MENDALAM, dan KAYA INFORMASI (minimal 160–250 kata, terbagi dalam 3–4 paragraf rapi + daftar poin bernomor 1, 2, 3... yang merangkum seluruh angka/syarat/fakta penting dari ke-1 s.d. 5 artikel modal + kalimat ajakan diskusi di akhir + 5-7 hashtag relevan). Caption yang lengkap menahan penonton membaca lama sementara video berputar ulang di latar belakang.`;

    const articlesFormatted = config.articles
      .map((art, idx) => {
        const raw = (art.rawText || "").trim();
        return `--- MULAI ARTIKEL MODAL ${idx + 1} ---
${raw}
--- AKHIR ARTIKEL MODAL ${idx + 1} ---`;
      })
      .join("\n\n");

    const signalInstructions = selectedSignals
      .map((s) => `- ${s.label}: ${s.instruction}`)
      .join("\n");

    const allChannelsGuide = Object.values(CHANNELS)
      .filter((c) => c.id !== "otomatis")
      .map((c) => `- ${c.label}: ${c.rule}`)
      .join("\n");

    const userPrompt = `PENGATURAN NASKAH:
- Jumlah Artikel Modal: ${config.articles.length} artikel (baris paling atas tiap artikel umumnya adalah judul berita diikuti badan beritanya)
- Kanal Berita: ${channelObj.label} (${channelObj.rule})
  Referensi Relativitas Lintas-Kanal bila isu beririsan:
${allChannelsGuide}
- Konsep Visual: ${styleObj.label} (${styleObj.direction})
- Target Durasi & Anggaran Kata Wajib: ${formatObj.durationLabel} (${formatObj.segmentGuide} Patokan keras: minimal ${formatObj.minWords} kata dan maksimal ${formatObj.maxWords} kata total gabungan seluruh narasi!)
- Fokus Pemicu Interaksi Algoritma:
${signalInstructions}

ARTIKEL MODAL SUMBER (100% FACT-LOCK HANYA DARI ISI ARTIKEL INI):

${articlesFormatted}

Keluarkan HANYA objek JSON valid sesuai skema (meta, segments, titles, caption). Pastikan "titles" hanya berisi kalimat judul bersih tanpa awalan "Opsi 1" atau keterangan dalam kurung, dan "caption" ditulis panjang serta kaya informasi dari artikel.`;

    return {
      systemInstruction,
      userPrompt,
      schema: RESPONSE_JSON_SCHEMA
    };
  }

  function buildZeroApiPromptPackage(config) {
    const { systemInstruction, userPrompt } = buildEditorialPrompts(config);
    const exampleJson = JSON.stringify(
      {
        meta: {
          judulVideo: "Judul Utama Video Explainer yang Tajam",
          format: "Video Vertikal (9:16) — YouTube Shorts / TikTok / Reels",
          durasi: "60-75 Detik",
          gaya: "Cepat, santai, informatif (fast-paced explainer)"
        },
        segments: [
          {
            timeRange: "[00:00 – 00:06]",
            segmentTitle: "HOOK",
            narasi: "Kalimat pembuka kasual teman dekat yang langsung memancing rasa penasaran...",
            visual: "Deskripsi shot host / animasi / sorotan bukti berita di layar...",
            teksLayar: "TEKS LAYAR SINGKAT MEMUKUL MATA?!",
            teksLayarBullets: [],
            audioSfx: "Pop / stabilo SFX + musik latar beat ringan mulai masuk."
          },
          {
            timeRange: "[00:06 – 00:16]",
            segmentTitle: "KONTEKS ISU",
            narasi: "Kalimat konteks singkat dan jembatan menuju rincian aturan/data...",
            visual: "Deskripsi visual segmen kedua...",
            teksLayar: "Teks Layar Segmen Kedua",
            teksLayarBullets: [
              "Poin Data 1 — Keterangan singkat (isi array ini jika segmen menampilkan daftar angka/syarat/peringkat, kosongkan [] jika tidak)"
            ],
            audioSfx: "Whoosh + digital counter ticking."
          }
        ],
        titles: [
          "Judul Pilihan Pertama Tanpa Label Opsi atau Kurung",
          "Judul Pilihan Kedua yang Bikin Penasaran",
          "Judul Pilihan Ketiga Berbasis Data / Aturan"
        ],
        caption:
          "Paragraf pembuka kaya kata kunci SEO.\n\nParagraf penjelasan konteks lengkap dari artikel.\n\nRincian poin penting yang wajib dicatat:\n1. Poin lengkap pertama...\n2. Poin lengkap kedua...\n3. Poin lengkap ketiga...\n\nPertanyaan penutup santai pemantik komentar.\n\n#Hashtag1 #Hashtag2 #Hashtag3"
      },
      null,
      2
    );

    return `${systemInstruction}

====================================================================
TUGAS KONVERSI ARTIKEL SEKARANG
====================================================================
${userPrompt}

FORMAT KELUARAN WAJIB (PENTING UNTUK CHATGPT / GEMINI):
- WAJIB bungkus seluruh jawaban dalam 1 code block \`\`\`json ... \`\`\` tanpa kata pengantar atau penutup di luar code block.
- Pastikan JSON 100% valid (gunakan \\n untuk baris baru di dalam string caption, JANGAN beri backslash \\ di akhir baris setelah tanda kutip, dan JANGAN ada koma menggantung sebelum } atau ]).
- Isi lengkap dari segmen HOOK awal hingga CALL TO ACTION (CTA) akhir mengikuti struktur persis berikut:

\`\`\`json
${exampleJson}
\`\`\``;
  }

  /**
   * Menghitung durasi baca nyata Bahasa Indonesia (memperhitungkan ekspansi pengucapan angka & jeda kalimat)
   * serta menyelaraskan kembali timecode [MM:SS - MM:SS] di setiap segmen dan total Durasi.
   */
  function formatMMSS(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function countRawWords(text) {
    const clean = String(text || "").replace(/^["“]+|["”]+$/g, "").trim();
    return clean ? clean.split(/\s+/).filter(Boolean).length : 0;
  }

  function estimateSegmentReadSeconds(narasiText, hasBullets) {
    const clean = String(narasiText || "").replace(/^["“]+|["”]+$/g, "").trim();
    if (!clean) return 3;

    const rawWords = clean.split(/\s+/).filter(Boolean).length;

    // Tambahan kata lisan saat mengucapkan angka/mata uang/persen dalam Bahasa Indonesia
    let extraSpokenWords = 0;
    if (/Rp\s*\d/gi.test(clean)) {
      extraSpokenWords += (clean.match(/Rp\s*\d/gi) || []).length; // kata "rupiah"
    }
    if (/%/g.test(clean)) {
      extraSpokenWords += (clean.match(/%/g) || []).length; // kata "persen"
    }
    const numberMatches = clean.match(/\d+(?:[.,]\d+)*/g) || [];
    numberMatches.forEach((numStr) => {
      const digitsOnly = numStr.replace(/\D/g, "");
      if (numStr.includes(",")) {
        extraSpokenWords += 2; // mis. "2,19" -> "dua koma sembilan belas"
      } else if (digitsOnly.length >= 4) {
        extraSpokenWords += 3; // mis. "1.840" / "100.000"
      } else if (digitsOnly.length === 3) {
        extraSpokenWords += 2; // mis. "312" / "160"
      } else if (digitsOnly.length === 2) {
        extraSpokenWords += 1; // mis. "41" / "14"
      }
    });

    const effectiveWords = rawWords + extraSpokenWords;
    const sentenceBreaks = (clean.match(/[.?!—]/g) || []).length;
    const clausePauses = (clean.match(/[,:;]/g) || []).length;

    // Kecepatan baca explainer kasual Bahasa Indonesia yang jelas & energik: ~2.55 kata lisan efektif/detik (~153 KPM)
    const speechSec = effectiveWords / 2.55;
    const pauseSec = sentenceBreaks * 0.28 + clausePauses * 0.12 + 0.35;
    const visualBuffer = hasBullets ? 0.6 : 0;

    return Math.max(3, Math.round(speechSec + pauseSec + visualBuffer));
  }

  function recalibrateScriptTiming(result) {
    if (!result || !Array.isArray(result.segments) || result.segments.length === 0) {
      return result;
    }

    let cursorSec = 0;
    let totalRawWords = 0;

    result.segments.forEach((seg) => {
      const hasBullets =
        Array.isArray(seg.teksLayarBullets) && seg.teksLayarBullets.length > 0;
      const segSec = estimateSegmentReadSeconds(seg.narasi, hasBullets);
      const startStr = formatMMSS(cursorSec);
      cursorSec += segSec;
      const endStr = formatMMSS(cursorSec);

      seg.timeRange = `[${startStr} – ${endStr}]`;
      seg._estSeconds = segSec;
      totalRawWords += countRawWords(seg.narasi);
    });

    if (!result.meta) result.meta = {};
    result.meta.durasi = `${cursorSec} Detik (${totalRawWords} kata narasi)`;
    result._totalSeconds = cursorSec;
    result._totalWords = totalRawWords;

    return result;
  }

  window.ExplainerRules = {
    CHANNELS,
    PRODUCTION_STYLES,
    FORMATS,
    SIGNALS,
    RESPONSE_JSON_SCHEMA,
    buildEditorialPrompts,
    buildZeroApiPromptPackage,
    estimateSegmentReadSeconds,
    recalibrateScriptTiming
  };
})();
