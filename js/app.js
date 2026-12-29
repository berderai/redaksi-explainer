/**
 * REDAKSI EXPLAINER STUDIO — PENGENDALI ANTARMUKA FUTURA 1 LEMBAR BERSIH + PENARIK LINK BERITA
 */
(function () {
  "use strict";

  const Rules = window.ExplainerRules;
  const Engine = window.ExplainerAIEngine;
  const Storage = window.ExplainerStorage;
  const Extractor = window.ExplainerUrlExtractor;

  const MAX_ARTICLES = 5;

  const state = {
    articles: [{ url: "", rawText: "", author: "" }],
    primaryChannel: "otomatis",
    format: "standar_65",
    productionStyle: "host_insert",
    signals: ["otomatis"],
    activeResult: null
  };

  const els = {};

  function init() {
    cacheDom();
    populateSelects();
    bindEvents();
    refreshApiStatusBadge();
    refreshHistoryCount();

    // Selalu buka dalam keadaan awal yang bersih (1 / 5 Artikel, 0 Kata) saat pertama dibuka
    state.articles = [{ url: "", rawText: "" }];
    renderArticleSlots();
    renderSignalChips();
  }

  function cacheDom() {
    const ids = [
      "btnCopyFullScript",
      "btnPrintFull",
      "btnPrintNarasi",
      "btnOpenHistory",
      "btnOpenSettings",
      "historyCount",
      "apiStatusDot",
      "apiStatusText",
      "badgeArticleCount",
      "badgeTotalInputWords",
      "articlesContainer",
      "btnAddArticle",
      "btnClearArticles",
      "selectPrimaryChannel",
      "selectFormat",
      "selectProductionStyle",
      "signalsContainer",
      "btnConvertApi",
      "btnConvertApiLabel",
      "btnOpenZeroApi",
      "progressBanner",
      "outputEmptyState",
      "outputSheetPaper",
      "metaJudulVideo",
      "metaFormat",
      "metaDurasi",
      "metaGaya",
      "segmentsContainer",
      "titlesList",
      "btnCopyCaptionOnly",
      "captionContent",
      "modalSettings",
      "inputApiKey",
      "inputModelName",
      "btnRemoveKey",
      "btnSaveSettings",
      "modalZeroApi",
      "btnCopyCompiledPrompt",
      "textareaCompiledPrompt",
      "textareaPasteJsonResult",
      "btnRenderZeroApi",
      "modalHistory",
      "historyListContainer",
      "toastNotification"
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  function populateSelects() {
    els.selectPrimaryChannel.innerHTML = Object.values(Rules.CHANNELS)
      .map((c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`)
      .join("");

    els.selectFormat.innerHTML = Object.values(Rules.FORMATS)
      .map((f) => `<option value="${f.id}">${escapeHtml(f.label)}</option>`)
      .join("");
    els.selectFormat.value = state.format;

    els.selectProductionStyle.innerHTML = Object.values(Rules.PRODUCTION_STYLES)
      .map((p) => `<option value="${p.id}">${escapeHtml(p.label)}</option>`)
      .join("");
  }

  function renderSignalChips() {
    els.signalsContainer.innerHTML = Object.values(Rules.SIGNALS)
      .map((sig) => {
        const active = state.signals.includes(sig.id);
        return `<button type="button" class="sig-chip ${
          active ? "active" : ""
        }" data-sig="${sig.id}">${escapeHtml(sig.label)}</button>`;
      })
      .join("");
  }

  function renderArticleSlots() {
    els.articlesContainer.innerHTML = state.articles
      .map((art, idx) => {
        const words = countWords(art.rawText);
        const canRemove = state.articles.length > 1;
        return `
        <div class="article-box-card" data-slot="${idx}">
          <div class="article-box-head">
            <span class="article-label">Artikel ${idx + 1}</span>
            <div class="article-head-right">
              <span data-wcount="${idx}">${words} kata</span>
              ${
                canRemove
                  ? `<button type="button" class="btn btn-text-danger btn-remove-slot" data-remove="${idx}">Hapus</button>`
                  : ""
              }
            </div>
          </div>

          <div class="url-fetch-row">
            <input
              type="url"
              class="input-slot-url"
              data-idx="${idx}"
              value="${escapeAttr(art.url || "")}"
              placeholder="Tempel link berita (IDN Times, Kompas, Detik, dll)..."
            />
            <button
              type="button"
              class="btn btn-outline btn-sm btn-fetch-url"
              data-fetch="${idx}"
            >
              Ambil Berita
            </button>
          </div>

          <textarea
            class="single-article-textarea"
            data-idx="${idx}"
            rows="6"
            placeholder="Judul berita di baris paling atas, diikuti isi badan beritanya di sini..."
          >${escapeHtml(art.rawText || "")}</textarea>
        </div>`;
      })
      .join("");

    els.btnAddArticle.disabled = state.articles.length >= MAX_ARTICLES;
    updateCountersAndSaveDraft();
  }

  function updateCountersAndSaveDraft() {
    const totalWords = state.articles.reduce(
      (sum, a) => sum + countWords(a.rawText),
      0
    );
    els.badgeArticleCount.textContent = `${state.articles.length} / ${MAX_ARTICLES} Artikel`;
    els.badgeTotalInputWords.textContent = `Total ${totalWords} kata`;
    Storage.saveActiveDraft({
      articles: state.articles,
      primaryChannel: state.primaryChannel,
      format: state.format,
      productionStyle: state.productionStyle,
      signals: state.signals
    });
  }

  function bindEvents() {
    // Ikat modal pengaturan, riwayat, dan tombol tutup paling awal agar selalu responsif
    if (els.btnOpenSettings) {
      els.btnOpenSettings.addEventListener("click", openSettingsModal);
    }
    if (els.btnSaveSettings) {
      els.btnSaveSettings.addEventListener("click", () => {
        Storage.saveSettings({
          apiKey: els.inputApiKey.value,
          model: els.inputModelName.value
        });
        refreshApiStatusBadge();
        closeModal("modalSettings");
        showToast("Kunci AI disimpan di browser Anda.");
      });
    }
    if (els.btnRemoveKey) {
      els.btnRemoveKey.addEventListener("click", () => {
        els.inputApiKey.value = "";
        Storage.saveSettings({ apiKey: "", model: els.inputModelName.value });
        refreshApiStatusBadge();
        showToast("Kunci AI dihapus.");
      });
    }
    if (els.btnOpenHistory) {
      els.btnOpenHistory.addEventListener("click", openHistoryModal);
    }
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () =>
        closeModal(btn.getAttribute("data-close"))
      );
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) bd.classList.add("hidden");
      });
    });

    // Input URL & 1 kotak teks artikel
    els.articlesContainer.addEventListener("input", (e) => {
      const idx = Number(e.target.getAttribute("data-idx"));
      if (Number.isNaN(idx) || !state.articles[idx]) return;

      if (e.target.classList.contains("input-slot-url")) {
        state.articles[idx].url = e.target.value;
      } else if (e.target.classList.contains("single-article-textarea")) {
        state.articles[idx].rawText = e.target.value;
        const wSpan = els.articlesContainer.querySelector(
          `[data-wcount="${idx}"]`
        );
        if (wSpan) wSpan.textContent = `${countWords(e.target.value)} kata`;
      }
      updateCountersAndSaveDraft();
    });

    // Klik Ambil Berita dari Link atau Hapus Slot
    els.articlesContainer.addEventListener("click", async (e) => {
      const fetchBtn = e.target.closest(".btn-fetch-url");
      if (fetchBtn) {
        const idx = Number(fetchBtn.getAttribute("data-fetch"));
        await handleFetchNewsUrl(idx, fetchBtn);
        return;
      }

      const remBtn = e.target.closest(".btn-remove-slot");
      if (remBtn && state.articles.length > 1) {
        const idx = Number(remBtn.getAttribute("data-remove"));
        state.articles.splice(idx, 1);
        renderArticleSlots();
      }
    });

    // Tekan Enter di input URL langsung menarik berita
    els.articlesContainer.addEventListener("keydown", async (e) => {
      if (e.key === "Enter" && e.target.classList.contains("input-slot-url")) {
        e.preventDefault();
        const idx = Number(e.target.getAttribute("data-idx"));
        const btn = els.articlesContainer.querySelector(
          `[data-fetch="${idx}"]`
        );
        if (btn) await handleFetchNewsUrl(idx, btn);
      }
    });

    if (els.btnAddArticle) {
      els.btnAddArticle.addEventListener("click", () => {
        if (state.articles.length < MAX_ARTICLES) {
          state.articles.push({ url: "", rawText: "", author: "" });
          renderArticleSlots();
        }
      });
    }

    if (els.btnClearArticles) {
      els.btnClearArticles.addEventListener("click", () => {
        state.articles = [{ url: "", rawText: "", author: "" }];
        renderArticleSlots();
        showToast("Kotak artikel dikosongkan.");
      });
    }

    els.selectPrimaryChannel.addEventListener("change", (e) => {
      state.primaryChannel = e.target.value;
      updateCountersAndSaveDraft();
    });

    els.selectFormat.addEventListener("change", (e) => {
      state.format = e.target.value;
      updateCountersAndSaveDraft();
    });

    els.selectProductionStyle.addEventListener("change", (e) => {
      state.productionStyle = e.target.value;
      updateCountersAndSaveDraft();
    });

    els.signalsContainer.addEventListener("click", (e) => {
      const chip = e.target.closest(".sig-chip");
      if (!chip) return;
      const sig = chip.getAttribute("data-sig");
      if (sig === "otomatis") {
        state.signals = ["otomatis"];
      } else {
        state.signals = state.signals.filter((s) => s !== "otomatis");
        if (state.signals.includes(sig)) {
          state.signals = state.signals.filter((s) => s !== sig);
        } else if (state.signals.length < 4) {
          state.signals.push(sig);
        }
        if (state.signals.length === 0) state.signals = ["otomatis"];
      }
      renderSignalChips();
      updateCountersAndSaveDraft();
    });

    // Konversi Naskah
    els.btnConvertApi.addEventListener("click", handleConvertWithApi);
    els.btnOpenZeroApi.addEventListener("click", openZeroApiModal);
    els.btnCopyCompiledPrompt.addEventListener("click", () => {
      copyToClipboard(els.textareaCompiledPrompt.value);
      showToast("Paket Prompt disalin! Tempel ke chat AI Anda.");
    });
    els.btnRenderZeroApi.addEventListener("click", handleRenderZeroApi);

    // Salin & Cetak (Lengkap maupun Narasi Saja — dengan pengaman null-safe)
    if (els.btnCopyFullScript) {
      els.btnCopyFullScript.addEventListener("click", copyFullSheetText);
    }
    if (els.btnCopyCaptionOnly) {
      els.btnCopyCaptionOnly.addEventListener("click", () => {
        copyToClipboard(els.captionContent.innerText.trim());
        showToast("Caption lengkap berhasil disalin!");
      });
    }
    if (els.btnPrintFull) {
      els.btnPrintFull.addEventListener("click", () => {
        document.body.classList.remove("print-narasi-only");
        window.print();
      });
    }
    if (els.btnPrintNarasi) {
      els.btnPrintNarasi.addEventListener("click", () => {
        document.body.classList.add("print-narasi-only");
        window.print();
      });
    }
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("print-narasi-only");
    });

    // Sinkronisasi edit langsung pada lembar kertas hasil
    if (els.outputSheetPaper) {
      els.outputSheetPaper.addEventListener("input", syncSheetEditsToState);
    }
  }

  async function handleFetchNewsUrl(idx, btnEl) {
    const slot = state.articles[idx];
    if (!slot) return;
    const rawUrl = (slot.url || "").trim();
    if (!rawUrl) {
      showToast("Tempel link berita terlebih dahulu di kolom link.", true);
      return;
    }

    const origLabel = btnEl.textContent;
    btnEl.disabled = true;
    btnEl.textContent = "Menarik...";

    try {
      const extracted = await Extractor.extractArticleFromUrl(rawUrl);
      slot.rawText = extracted.combinedText;
      slot.author = extracted.author || "";
      renderArticleSlots();
      const repNote = slot.author ? ` (Reporter: ${slot.author})` : "";
      showToast(`Judul & isi berita${repNote} berhasil ditarik ke Artikel ${idx + 1}!`);
    } catch (err) {
      showToast(err.message || "Gagal menarik link berita.", true);
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = origLabel;
    }
  }

  function applyConfigToForm(cfg) {
    state.articles =
      Array.isArray(cfg.articles) && cfg.articles.length > 0
        ? cfg.articles.slice(0, MAX_ARTICLES).map((a) => {
            // Kompatibilitas draf lama yang memisah title & content
            const combined =
              a.rawText != null
                ? a.rawText
                : [a.title, a.content].filter(Boolean).join("\n\n");
            return { url: a.url || "", rawText: combined, author: a.author || "" };
          })
        : [{ url: "", rawText: "", author: "" }];

    state.primaryChannel = cfg.primaryChannel || "otomatis";
    state.format = cfg.format && Rules.FORMATS[cfg.format] ? cfg.format : "standar_65";
    state.productionStyle =
      cfg.productionStyle && Rules.PRODUCTION_STYLES[cfg.productionStyle]
        ? cfg.productionStyle
        : "host_insert";
    state.signals =
      Array.isArray(cfg.signals) && cfg.signals.length > 0
        ? cfg.signals
        : ["otomatis"];

    els.selectPrimaryChannel.value = state.primaryChannel;
    els.selectFormat.value = state.format;
    els.selectProductionStyle.value = state.productionStyle;

    renderArticleSlots();
    renderSignalChips();
  }

  function collectValidConfig() {
    const filled = state.articles.filter(
      (a) => (a.rawText || "").trim().length > 0
    );
    if (filled.length === 0) {
      throw new Error(
        "Masukkan minimal 1 artikel berita (ambil dari link atau tempel teksnya di kotak Artikel 1)."
      );
    }

    return {
      articles: filled,
      primaryChannel: state.primaryChannel,
      format: state.format,
      productionStyle: state.productionStyle,
      signals: state.signals
    };
  }

  async function handleConvertWithApi() {
    let config;
    try {
      config = collectValidConfig();
    } catch (err) {
      showToast(err.message, true);
      return;
    }

    const settings = Storage.loadSettings();
    if (!settings.apiKey) {
      openSettingsModal();
      showToast(
        "Tempel Gemini API Key Gratis Anda terlebih dahulu, atau gunakan tombol 'Mode Tanpa API'.",
        true
      );
      return;
    }

    setLoading(true, "Meramu naskah explainer dari artikel Anda...");
    try {
      const result = await Engine.generateWithGeminiFreeTier(
        config,
        settings,
        (msg) => setLoading(true, msg)
      );
      renderSheetOutput(result, true, config);
      refreshApiStatusBadge();
      showToast("Lembar naskah selesai dibuat!");
    } catch (err) {
      showToast(err.message || "Gagal membuat naskah.", true);
    } finally {
      setLoading(false);
    }
  }

  function openZeroApiModal() {
    let config;
    try {
      config = collectValidConfig();
    } catch (err) {
      showToast(err.message, true);
      return;
    }

    els.textareaCompiledPrompt.value =
      Rules.buildZeroApiPromptPackage(config);
    els.textareaPasteJsonResult.value = "";
    els.modalZeroApi.classList.remove("hidden");
  }

  function handleRenderZeroApi() {
    try {
      const config = collectValidConfig();
      const parsed = Engine.parseAndNormalizeOutput(
        els.textareaPasteJsonResult.value,
        config
      );
      closeModal("modalZeroApi");
      renderSheetOutput(parsed, true, config);
      showToast("Lembar naskah berhasil dirender!");
    } catch (err) {
      showToast(err.message, true);
    }
  }

  /**
   * Merender Lembar Kertas Hasil Naskah persis seperti Dummy Futura yang disetujui
   */
  function renderSheetOutput(result, saveToHist, usedConfig) {
    state.activeResult = result;

    els.outputEmptyState.classList.add("hidden");
    els.outputSheetPaper.classList.remove("hidden");
    els.btnCopyFullScript.classList.remove("hidden");
    els.btnPrintFull.classList.remove("hidden");
    els.btnPrintNarasi.classList.remove("hidden");

    els.metaJudulVideo.textContent = result.meta.judulVideo;
    els.metaFormat.textContent = result.meta.format;
    els.metaDurasi.textContent = result.meta.durasi;
    els.metaGaya.textContent = result.meta.gaya;

    // Render segmen-segmen dengan Narasi di paling atas
    els.segmentsContainer.innerHTML = result.segments
      .map((seg, idx) => {
        const hasBullets =
          Array.isArray(seg.teksLayarBullets) &&
          seg.teksLayarBullets.length > 0;
        const subBulletsHtml = hasBullets
          ? `<ul class="sub-bullets-blue">${seg.teksLayarBullets
              .map(
                (b, bIdx) =>
                  `<li class="editable" contenteditable="true" data-seg="${idx}" data-bullet="${bIdx}">${escapeHtml(
                    b
                  )}</li>`
              )
              .join("")}</ul>`
          : "";

        return `
        <div class="segment-item">
          <div class="segment-bar editable" contenteditable="true" data-seg="${idx}" data-field="header">${escapeHtml(
          `${seg.timeRange} ${seg.segmentTitle}`
        )}</div>

          <div class="narasi-box">
            <span class="narasi-label">• Narasi:</span>
            <span class="editable" contenteditable="true" data-seg="${idx}" data-field="narasi">"${escapeHtml(
          seg.narasi
        )}"</span>
          </div>

          <div class="bullet-block">
            <div class="bullet-line">
              <span class="bullet-dot">•</span>
              <span class="bullet-key">Visual:</span>
              <span class="bullet-val editable" contenteditable="true" data-seg="${idx}" data-field="visual">${escapeHtml(
          seg.visual
        )}</span>
            </div>
          </div>

          <div class="bullet-block">
            <div class="bullet-line">
              <span class="bullet-dot">•</span>
              <span class="bullet-key">Teks Layar:</span>
              <span class="bullet-val editable" contenteditable="true" data-seg="${idx}" data-field="teksLayar">${escapeHtml(
          hasBullets && !seg.teksLayar ? "" : seg.teksLayar
        )}</span>
            </div>
            ${subBulletsHtml}
          </div>

          <div class="bullet-block">
            <div class="bullet-line">
              <span class="bullet-dot">•</span>
              <span class="bullet-key">Audio / SFX:</span>
              <span class="bullet-val editable" contenteditable="true" data-seg="${idx}" data-field="audioSfx">${escapeHtml(
          seg.audioSfx
        )}</span>
            </div>
          </div>
        </div>`;
      })
      .join("");

    // Render daftar Judul bersih (tanpa Opsi X / keterangan kurung)
    els.titlesList.innerHTML = (result.titles || [])
      .map(
        (t, idx) =>
          `<li class="editable" contenteditable="true" data-title-idx="${idx}">${escapeHtml(
            t
          )}</li>`
      )
      .join("");

    // Render Caption panjang kaya informasi
    els.captionContent.textContent = result.caption || "";

    if (saveToHist) {
      const cfg = usedConfig || {
        articles: state.articles,
        primaryChannel: state.primaryChannel,
        format: state.format,
        productionStyle: state.productionStyle,
        signals: state.signals
      };
      Storage.saveToHistory({
        title: result.meta.judulVideo,
        config: cfg,
        result
      });
      refreshHistoryCount();
    }
  }

  function syncSheetEditsToState(e) {
    if (!state.activeResult) return;
    const t = e.target;

    if (t === els.metaJudulVideo) {
      state.activeResult.meta.judulVideo = t.innerText.trim();
    } else if (t === els.metaFormat) {
      state.activeResult.meta.format = t.innerText.trim();
    } else if (t === els.metaDurasi) {
      state.activeResult.meta.durasi = t.innerText.trim();
    } else if (t === els.metaGaya) {
      state.activeResult.meta.gaya = t.innerText.trim();
    } else if (t === els.captionContent) {
      state.activeResult.caption = t.innerText.trim();
    } else if (t.hasAttribute("data-title-idx")) {
      const idx = Number(t.getAttribute("data-title-idx"));
      state.activeResult.titles[idx] = t.innerText.trim();
    } else if (t.hasAttribute("data-seg")) {
      const sIdx = Number(t.getAttribute("data-seg"));
      const seg = state.activeResult.segments[sIdx];
      if (!seg) return;
      if (t.hasAttribute("data-bullet")) {
        const bIdx = Number(t.getAttribute("data-bullet"));
        seg.teksLayarBullets[bIdx] = t.innerText.trim();
      } else {
        const field = t.getAttribute("data-field");
        if (field === "narasi") {
          seg.narasi = t.innerText.replace(/^["“]+|["”]+$/g, "").trim();
          // Hitung ulang otomatis seluruh rentang detik [MM:SS - MM:SS] & total Durasi baca nyata
          if (typeof Rules.recalibrateScriptTiming === "function") {
            Rules.recalibrateScriptTiming(state.activeResult);
            els.metaDurasi.textContent = state.activeResult.meta.durasi;
            state.activeResult.segments.forEach((sItem, sIndex) => {
              const barEl = els.segmentsContainer.querySelector(
                `.segment-bar[data-seg="${sIndex}"]`
              );
              if (barEl) {
                barEl.textContent = `${sItem.timeRange} ${sItem.segmentTitle}`;
              }
            });
          }
        } else if (field === "header") {
          const raw = t.innerText.trim();
          const m = raw.match(/^(\[[^\]]+\])\s*(.*)$/);
          if (m) {
            seg.timeRange = m[1];
            seg.segmentTitle = m[2];
          } else {
            seg.segmentTitle = raw;
          }
        } else if (field && seg[field] !== undefined) {
          seg[field] = t.innerText.trim();
        }
      }
    }
  }

  /**
   * Menyalin seluruh lembar hasil naskah persis sesuai format contoh yang diminta pengguna
   */
  function copyFullSheetText() {
    if (!state.activeResult) return;
    const r = state.activeResult;
    const lines = [
      `Judul Video: ${r.meta.judulVideo}`,
      `Format: ${r.meta.format}`,
      `Durasi: ${r.meta.durasi}`,
      `Gaya: ${r.meta.gaya}`,
      ""
    ];

    r.segments.forEach((seg) => {
      lines.push(`${seg.timeRange} ${seg.segmentTitle}`);
      lines.push(`• Narasi: "${seg.narasi}"`);
      lines.push(`• Visual: ${seg.visual}`);
      if (
        Array.isArray(seg.teksLayarBullets) &&
        seg.teksLayarBullets.length > 0
      ) {
        lines.push(
          seg.teksLayar ? `• Teks Layar: ${seg.teksLayar}` : `• Teks Layar:`
        );
        seg.teksLayarBullets.forEach((b) => lines.push(`\t• ${b}`));
      } else {
        lines.push(`• Teks Layar: ${seg.teksLayar}`);
      }
      lines.push(`• Audio / SFX: ${seg.audioSfx}`);
      lines.push("");
    });

    if (Array.isArray(r.titles) && r.titles.length > 0) {
      lines.push(`• Judul:`);
      r.titles.forEach((t) => lines.push(`\t• ${t}`));
      lines.push("");
    }

    if (r.caption) {
      lines.push(`• Caption:`);
      lines.push(r.caption);
    }

    copyToClipboard(lines.join("\n").trim());
    showToast("Seluruh lembar naskah berhasil disalin!");
  }

  async function openSettingsModal() {
    const s = Storage.loadSettings();
    els.inputApiKey.value = s.apiKey || "";
    els.inputModelName.value =
      s.model || Storage.DEFAULT_MODEL || "gemini-3.5-flash-lite";
    // Buka jendela modal seketika (0ms) sebelum memanggil jaringan agar tidak pernah terasa macet
    els.modalSettings.classList.remove("hidden");

    if (s.apiKey && Engine.discoverAvailableModels) {
      try {
        const liveModels = await Engine.discoverAvailableModels(s.apiKey);
        if (Array.isArray(liveModels) && liveModels.length > 0) {
          els.inputModelName.innerHTML = liveModels
            .map(
              (m) =>
                `<option value="${escapeAttr(m)}">${escapeHtml(m)}${
                  m === "gemini-3.5-flash-lite" ? " (Rekomendasi)" : ""
                }</option>`
            )
            .join("");
        }
        els.inputModelName.value =
          s.model || Storage.DEFAULT_MODEL || "gemini-3.5-flash-lite";
        if (!els.inputModelName.value && els.inputModelName.options.length > 0) {
          els.inputModelName.selectedIndex = 0;
        }
      } catch (_) {}
    }
  }

  function refreshApiStatusBadge() {
    const s = Storage.loadSettings();
    const hasKey = Boolean((s.apiKey || "").trim());
    els.apiStatusDot.className = `status-dot ${hasKey ? "online" : "offline"}`;
    els.apiStatusText.textContent = hasKey
      ? `AI Aktif (${s.model})`
      : "Kunci AI Gratis";
  }

  function openHistoryModal() {
    const list = Storage.loadHistory();
    if (list.length === 0) {
      els.historyListContainer.innerHTML = `<p class="helper-text">Belum ada riwayat naskah tersimpan.</p>`;
    } else {
      els.historyListContainer.innerHTML = list
        .map((item) => {
          const dt = new Date(item.createdAt).toLocaleString("id-ID");
          return `
          <div class="history-row">
            <div>
              <strong>${escapeHtml(item.title)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(
                dt
              )}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-outline btn-sm" data-load-hist="${
                item.id
              }">Buka</button>
              <button type="button" class="btn btn-text-danger" data-del-hist="${
                item.id
              }">Hapus</button>
            </div>
          </div>`;
        })
        .join("");
    }

    els.historyListContainer
      .querySelectorAll("[data-load-hist]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-load-hist");
          const found = Storage.loadHistory().find((x) => x.id === id);
          if (found) {
            if (found.config) applyConfigToForm(found.config);
            if (found.result) {
              const normalized = Engine.parseAndNormalizeOutput(
                JSON.stringify(found.result)
              );
              renderSheetOutput(normalized, false);
            }
            closeModal("modalHistory");
            showToast("Naskah dibuka dari riwayat.");
          }
        });
      });

    els.historyListContainer
      .querySelectorAll("[data-del-hist]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          Storage.deleteHistoryItem(btn.getAttribute("data-del-hist"));
          refreshHistoryCount();
          openHistoryModal();
        });
      });

    els.modalHistory.classList.remove("hidden");
  }

  function refreshHistoryCount() {
    els.historyCount.textContent = String(Storage.loadHistory().length);
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  }

  function setLoading(isLoading, msg) {
    els.btnConvertApi.disabled = isLoading;
    els.btnOpenZeroApi.disabled = isLoading;
    if (isLoading) {
      els.progressBanner.textContent = msg || "Meramu naskah...";
      els.progressBanner.classList.remove("hidden");
      els.btnConvertApiLabel.textContent = "Sedang Meramu Naskah...";
    } else {
      els.progressBanner.classList.add("hidden");
      els.btnConvertApiLabel.textContent = "Buat Naskah Explainer";
    }
  }

  function countWords(str) {
    const s = (str || "").trim();
    return s ? s.split(/\s+/).filter(Boolean).length : 0;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
  }

  let toastTimer = null;
  function showToast(msg, isWarning) {
    els.toastNotification.textContent = msg;
    els.toastNotification.style.background = isWarning ? "#92400e" : "#0f172a";
    els.toastNotification.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toastNotification.classList.add("hidden");
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
