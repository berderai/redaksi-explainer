/**
 * REDAKSI EXPLAINER STUDIO — MESIN AI GRATIS DENGAN AUTO-DISCOVERY MODEL AKTIF
 * Mendukung model generasi terbaru (gemini-3.5-flash-lite, gemini-4-hydrogen, dll.)
 * serta otomatis mendeteksi daftar model aktif dari akun Google AI Studio pengguna (/v1beta/models)
 * apabila terjadi pergantian versi model oleh Google di masa depan.
 */
(function () {
  "use strict";

  const DEFAULT_FREE_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-4-hydrogen",
    "gemini-helium",
    "gemini-flash-latest"
  ];

  let cachedDiscoveredModels = null;

  /**
   * Mengambil daftar model teks aktif langsung dari API Key pengguna
   */
  async function discoverAvailableModels(apiKey) {
    const cleanKey = (apiKey || "").trim();
    if (!cleanKey) return DEFAULT_FREE_MODELS;

    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
          cleanKey
        )}`
      );
      if (!resp.ok) return DEFAULT_FREE_MODELS;
      const data = await resp.json();
      const models = Array.isArray(data.models) ? data.models : [];

      const valid = models
        .filter((m) => {
          const name = String(m.name || "").replace(/^models\//, "");
          const methods = Array.isArray(m.supportedGenerationMethods)
            ? m.supportedGenerationMethods
            : [];
          if (!methods.includes("generateContent")) return false;
          if (!/^gemini/i.test(name)) return false;
          // Singkirkan model khusus non-teks (tts, image, audio, embedding, vision-only, model 1.x/2.0/2.5 yang dipensiunkan)
          if (
            /tts|image|imagen|veo|embedding|aqa|audio|robotics|computer-use|^gemini-(1\.|2\.0|2\.5)/i.test(
              name
            )
          ) {
            return false;
          }
          return true;
        })
        .map((m) => String(m.name || "").replace(/^models\//, ""));

      // Urutkan agar gemini-3.5-flash-lite / flash / hydrogen berada di prioritas atas
      valid.sort((a, b) => {
        const rank = (s) => {
          if (s === "gemini-3.5-flash-lite") return 0;
          if (/3\.5-flash|3\.6-flash|4-hydrogen|helium/i.test(s)) return 1;
          if (/flash/i.test(s)) return 2;
          return 3;
        };
        return rank(a) - rank(b);
      });

      if (valid.length > 0) {
        cachedDiscoveredModels = valid;
        return valid;
      }
    } catch (_) {
      // Gunakan daftar default bila gagal memuat katalog
    }
    return DEFAULT_FREE_MODELS;
  }

  function repairChatGptJsonText(text) {
    let s = String(text || "").trim();
    // Hapus trailing comma sebelum } atau ]
    s = s.replace(/,\s*([}\]])/g, "$1");

    // Scanner state-machine untuk memperbaiki backslash nyasar (mis. "#tag"\ ),
    // markdown escape ilegal (\# \_ \*), dan newline mentah di dalam string JSON.
    let out = "";
    let inString = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (!inString) {
        if (ch === "“" || ch === "”") {
          out += '"';
          inString = true;
          continue;
        }
        if (ch === '"') {
          inString = true;
          out += ch;
          continue;
        }
        // Buang backslash nyasar di luar string (sering muncul di ujung baris salinan ChatGPT seperti "\ )
        if (ch === "\\") {
          continue;
        }
        out += ch;
      } else {
        if (ch === "\\") {
          const next = s[i + 1];
          if (next === undefined) {
            continue;
          }
          if (
            next === '"' ||
            next === "\\" ||
            next === "/" ||
            next === "b" ||
            next === "f" ||
            next === "n" ||
            next === "r" ||
            next === "t"
          ) {
            out += ch + next;
            i += 1;
            continue;
          }
          if (next === "u" && /^[0-9a-fA-F]{4}/.test(s.slice(i + 2, i + 6))) {
            out += s.slice(i, i + 6);
            i += 5;
            continue;
          }
          if (next === "\r" || next === "\n") {
            out += "\\n";
            if (next === "\r" && s[i + 2] === "\n") i += 2;
            else i += 1;
            continue;
          }
          // Escape markdown non-JSON seperti \# \_ \* \- \( \)
          out += next;
          i += 1;
          continue;
        }
        if (ch === '"') {
          inString = false;
          out += ch;
          continue;
        }
        if (ch === "\n") {
          out += "\\n";
          continue;
        }
        if (ch === "\r") {
          continue;
        }
        out += ch;
      }
    }

    return out.replace(/,\s*([}\]])/g, "$1").trim();
  }

  function parseAndNormalizeOutput(rawText, config) {
    if (!rawText || typeof rawText !== "string") {
      throw new Error("Kotak Langkah 2 masih kosong. Tempel dulu jawaban JSON dari AI.");
    }

    if (
      rawText.includes("TUGAS KONVERSI ARTIKEL SEKARANG") ||
      rawText.includes("Judul Utama Video Explainer yang Tajam")
    ) {
      throw new Error(
        "Yang Anda tempel masih teks Prompt dari Langkah 1 (belum dijawab oleh AI). Kirim dulu Prompt Langkah 1 ke chat AI, lalu tempel jawaban AI-nya ke kotak Langkah 2!"
      );
    }

    let cleaned = rawText.trim();
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      cleaned = fenceMatch[1].trim();
    } else {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleaned = cleaned.slice(firstBrace, lastBrace + 1);
      }
    }

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (_) {
      try {
        const repaired = repairChatGptJsonText(cleaned);
        parsed = JSON.parse(repaired);
      } catch (err2) {
        throw new Error(
          "Format JSON tidak valid atau terpotong. Di ChatGPT, klik tombol 'Copy code' di pojok blok JSON lalu tempel dari '{' sampai '}'."
        );
      }
    }

    return normalizeResultShape(parsed, config);
  }

  function cleanTitleOption(rawTitle) {
    return String(rawTitle || "")
      .replace(
        /^(?:opsi|pilihan|judul|alternatif)\s*\d*\s*(?:\([^)]*\))?\s*[:\-–]\s*/i,
        ""
      )
      .replace(/^\([^)]*\)\s*[:\-–]?\s*/, "")
      .trim();
  }

  function formatCaptionWithCredits(rawCaption, config) {
    const raw = String(rawCaption || "").trim();
    if (!raw) return "";

    if (/Artikel IDN Times sekarang bisa dibaca di IDN App/i.test(raw)) {
      return raw;
    }

    const reporters = [];
    if (config && Array.isArray(config.articles)) {
      config.articles.forEach((a) => {
        const auth = String((a && a.author) || "").trim();
        if (auth && !reporters.includes(auth)) {
          reporters.push(auth);
        }
      });
    }
    const reporterLine = reporters.length
      ? `Reporter: ${reporters.join(", ")}`
      : "Reporter:";
    const editorLine = reporters.length
      ? `Video Editor: ${reporters.join(", ")}`
      : "Video Editor:";

    let bodyPart = raw;
    let hashtagPart = "";
    const tagMatch = raw.match(/(?:\r?\n)+\s*(#[^\s#]+(?:\s+#[^\s#]+)*)\s*$/);
    if (tagMatch && tagMatch.index !== undefined) {
      bodyPart = raw.slice(0, tagMatch.index).trim();
      hashtagPart = tagMatch[1].trim();
    }

    const creditBlock = [
      reporterLine,
      editorLine,
      "",
      "Artikel IDN Times sekarang bisa dibaca di IDN App, lho, download sekarang di Google Play Store & App Store!",
      "Temukan info TERBARU lainnya: @IDNTimes @IDNTimes.Korea @IDNTimes.Community @IDNTimes.Hype @Duniaku_com @Popbela_com @Popbela.Beauty @Popmama_com @Yummy.idn"
    ].join("\n");

    return hashtagPart
      ? `${bodyPart}\n\n${creditBlock}\n\n${hashtagPart}`
      : `${bodyPart}\n\n${creditBlock}`;
  }

  function normalizeResultShape(data, config) {
    const meta = data.meta || {};
    let rawSegments = Array.isArray(data.segments) ? data.segments : [];

    if (rawSegments.length === 0 && Array.isArray(data.scenes)) {
      rawSegments = data.scenes.map((s) => ({
        timeRange: `[${s.timecode || "00:00"}]`,
        segmentTitle: (s.viralBlockTag || "SEGMEN")
          .replace(/^BLOK\s*\d+\s*:\s*/i, "")
          .toUpperCase(),
        narasi: s.spokenScript || "",
        visual: s.shotAndStaging || "",
        teksLayar: s.onScreenGraphic || "",
        teksLayarBullets: [],
        audioSfx: s.sfxAndMusic || ""
      }));
    }

    if (rawSegments.length === 0) {
      throw new Error("Hasil JSON tidak memiliki daftar segmen naskah.");
    }

    const segments = rawSegments.map((seg) => {
      let tr = String(seg.timeRange || "").trim();
      if (tr && !tr.startsWith("[")) tr = `[${tr}]`;
      const cleanSegTitle = String(seg.segmentTitle || "SEGMEN")
        .replace(/\s*\(ESENSI:[^)]*\)/gi, "")
        .trim()
        .toUpperCase();

      return {
        timeRange: tr || "[00:00 - 00:06]",
        segmentTitle: cleanSegTitle,
        narasi: String(seg.narasi || "").replace(/^["“]+|["”]+$/g, "").trim(),
        visual: String(seg.visual || "").trim(),
        teksLayar: String(seg.teksLayar || "").trim(),
        teksLayarBullets: Array.isArray(seg.teksLayarBullets)
          ? seg.teksLayarBullets.map((b) => String(b || "").trim()).filter(Boolean)
          : [],
        audioSfx: String(seg.audioSfx || "").trim()
      };
    });

    const rawTitles = Array.isArray(data.titles) ? data.titles : [];
    const cleanedTitles = rawTitles.map(cleanTitleOption).filter(Boolean);
    if (cleanedTitles.length === 0 && meta.judulVideo) {
      cleanedTitles.push(cleanTitleOption(meta.judulVideo));
    }

    const rawCaptionText =
      data.caption ||
      (data.distributionPack && data.distributionPack.twoStageCaption) ||
      "";
    const captionText = formatCaptionWithCredits(rawCaptionText, config);

    const out = {
      meta: {
        judulVideo:
          cleanTitleOption(meta.judulVideo) ||
          cleanedTitles[0] ||
          "Naskah Video Explainer",
        format:
          meta.format ||
          "Video Vertikal (9:16) - YouTube Shorts / TikTok / Reels",
        durasi: (meta.durasi || "60-75 Detik").replace(/±/g, "Sekitar "),
        gaya: meta.gaya || "Cepat, santai, informatif (fast-paced explainer)"
      },
      segments,
      titles: cleanedTitles,
      caption: String(captionText).trim()
    };

    // Kalibrasi otomatis seluruh timecode [MM:SS - MM:SS] & total Durasi agar 100% sesuai durasi baca nyata
    if (
      window.ExplainerRules &&
      typeof window.ExplainerRules.recalibrateScriptTiming === "function"
    ) {
      return window.ExplainerRules.recalibrateScriptTiming(out);
    }
    return out;
  }

  async function generateWithGeminiFreeTier(config, settings, onProgress) {
    const apiKey = (settings.apiKey || "").trim();
    if (!apiKey) {
      throw new Error("MISSING_API_KEY");
    }

    const { systemInstruction, userPrompt, schema } =
      window.ExplainerRules.buildEditorialPrompts(config);

    const preferredModel = (settings.model || "gemini-3.5-flash-lite").trim();

    // Kumpulkan kandidat model: pilihan pengguna -> hasil auto-discovery dari API key -> daftar default terbaru
    const discovered =
      cachedDiscoveredModels || (await discoverAvailableModels(apiKey));
    const candidateModels = [];
    [preferredModel, ...discovered, ...DEFAULT_FREE_MODELS].forEach((m) => {
      if (m && !candidateModels.includes(m) && !/^gemini-(1\.|2\.0|2\.5)/i.test(m)) {
        candidateModels.push(m);
      }
    });

    let lastError = null;

    for (let i = 0; i < candidateModels.length; i++) {
      const modelName = candidateModels[i];
      if (typeof onProgress === "function") {
        onProgress(
          `Meramu naskah explainer dari ${config.articles.length} artikel (${modelName})...`
        );
      }

      try {
        const resultText = await callGeminiEndpoint({
          apiKey,
          modelName,
          systemInstruction,
          userPrompt,
          schema,
          useStrictSchema: true
        });
        // Jika model cadangan berhasil sementara pilihan lama gagal, simpan model yang berhasil
        if (modelName !== preferredModel && window.ExplainerStorage) {
          window.ExplainerStorage.saveSettings({ apiKey, model: modelName });
        }
        return parseAndNormalizeOutput(resultText, config);
      } catch (err) {
        lastError = err;
        if (err && err.isInvalidKey) throw err;
        if (err && err.isSchemaError) {
          try {
            const fallbackPrompt =
              window.ExplainerRules.buildZeroApiPromptPackage(config);
            const fallbackText = await callGeminiEndpoint({
              apiKey,
              modelName,
              systemInstruction:
                "Keluarkan hanya JSON valid sesuai contoh tanpa teks pengantar.",
              userPrompt: fallbackPrompt,
              schema: null,
              useStrictSchema: false
            });
            if (modelName !== preferredModel && window.ExplainerStorage) {
              window.ExplainerStorage.saveSettings({ apiKey, model: modelName });
            }
            return parseAndNormalizeOutput(fallbackText, config);
          } catch (innerErr) {
            lastError = innerErr;
          }
        }
      }
    }

    throw (
      lastError ||
      new Error(
        "Gagal menghubungi Gemini API. Gunakan Mode Tanpa API untuk tetap merender gratis."
      )
    );
  }

  async function callGeminiEndpoint({
    apiKey,
    modelName,
    systemInstruction,
    userPrompt,
    schema,
    useStrictSchema
  }) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const generationConfig = {
      temperature: 0.48,
      responseMimeType: "application/json"
    };
    if (useStrictSchema && schema) {
      generationConfig.responseSchema = schema;
    }

    const body = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiMsg =
        (payload && payload.error && payload.error.message) ||
        `HTTP ${response.status}`;
      const err = new Error(`Gemini API (${modelName}): ${apiMsg}`);
      if (
        response.status === 400 &&
        /API key not valid|API_KEY_INVALID/i.test(apiMsg)
      ) {
        err.isInvalidKey = true;
        err.message =
          "API Key tidak valid. Periksa kembali kunci yang Anda simpan di tombol Kunci AI Gratis.";
      } else if (
        response.status === 400 &&
        /responseSchema|schema/i.test(apiMsg)
      ) {
        err.isSchemaError = true;
      } else if (response.status === 429) {
        err.isRateLimit = true;
        err.message = `Kuota menit/harian model ${modelName} sedang penuh. Mencoba model lain...`;
      }
      throw err;
    }

    const candidate = payload.candidates && payload.candidates[0];
    const parts =
      candidate && candidate.content && Array.isArray(candidate.content.parts)
        ? candidate.content.parts
        : [];
    const combinedText = parts.map((p) => p.text || "").join("");

    if (!combinedText) {
      throw new Error(`Respons dari model ${modelName} kosong.`);
    }

    return combinedText;
  }

  window.ExplainerAIEngine = {
    DEFAULT_FREE_MODELS,
    discoverAvailableModels,
    parseAndNormalizeOutput,
    generateWithGeminiFreeTier
  };
})();
