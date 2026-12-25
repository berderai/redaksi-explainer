/**
 * REDAKSI EXPLAINER STUDIO — PENYIMPANAN LOKAL BROWSER
 * Otomatis memigrasikan nama model lama (gemini-2.x) ke model aktif terbaru (gemini-3.5-flash-lite).
 */
(function () {
  "use strict";

  const SETTINGS_KEY = "redaksi_explainer_settings_v1";
  const HISTORY_KEY = "redaksi_explainer_history_v1";
  const DRAFT_KEY = "redaksi_explainer_active_draft_v1";
  const MAX_HISTORY = 25;
  const DEFAULT_MODEL = "gemini-3.5-flash-lite";

  function migrateRetiredModel(modelName) {
    const m = String(modelName || "").trim();
    if (!m || /^gemini-(1\.|2\.0|2\.5)/i.test(m)) {
      return DEFAULT_MODEL;
    }
    return m;
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        return { apiKey: "", model: DEFAULT_MODEL };
      }
      const parsed = JSON.parse(raw);
      const migratedModel = migrateRetiredModel(parsed.model);
      if (migratedModel !== parsed.model) {
        saveSettings({ apiKey: parsed.apiKey || "", model: migratedModel });
      }
      return {
        apiKey: parsed.apiKey || "",
        model: migratedModel
      };
    } catch (_) {
      return { apiKey: "", model: DEFAULT_MODEL };
    }
  }

  function saveSettings(settings) {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        apiKey: (settings.apiKey || "").trim(),
        model: migrateRetiredModel(settings.model)
      })
    );
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveToHistory(entry) {
    const history = loadHistory();
    const record = {
      id: entry.id || "scr_" + Date.now(),
      createdAt: new Date().toISOString(),
      title: entry.title || "Naskah Explainer",
      config: entry.config,
      result: entry.result
    };
    const filtered = history.filter((item) => item.id !== record.id);
    filtered.unshift(record);
    const trimmed = filtered.slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    return record;
  }

  function deleteHistoryItem(id) {
    const history = loadHistory().filter((item) => item.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    return history;
  }

  function saveActiveDraft(config) {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(config));
    } catch (_) {}
  }

  function loadActiveDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  window.ExplainerStorage = {
    DEFAULT_MODEL,
    loadSettings,
    saveSettings,
    loadHistory,
    saveToHistory,
    deleteHistoryItem,
    saveActiveDraft,
    loadActiveDraft
  };
})();
