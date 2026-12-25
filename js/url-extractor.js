/**
 * REDAKSI EXPLAINER STUDIO — PENARIK JUDUL & BADAN BERITA DARI LINK PORTAL (IDN TIMES, DLL)
 * Mendukung:
 * 1. Penambahan otomatis ?page=all (IDN Times, Kompas, Tribun) & ?single=1 (Detik, CNN, CNBC)
 *    agar berita multi-halaman terambil utuh dari awal sampai akhir.
 * 2. Jalur Server Lokal Python (/api/extract) bila dijalankan lewat Jalankan_Studio.bat (paling cepat & bebas CORS).
 * 3. Jalur Browser Murni (file:// atau hosting statis gratis) menggunakan Jina Reader + CORS Proxy HTML/JSON-LD/__NEXT_DATA__ Parser.
 */
(function () {
  "use strict";

  /**
   * Menormalisasi URL portal berita Indonesia agar memuat seluruh halaman (page=all / single=1)
   */
  function normalizeNewsUrl(rawUrl) {
    let u;
    try {
      u = new URL(rawUrl.trim());
    } catch (_) {
      throw new Error("Format link berita tidak valid. Pastikan diawali https://...");
    }

    const host = u.hostname.toLowerCase();
    if (
      /idntimes\.com|kompas\.com|tribunnews\.com|grid\.id|pikiran-rakyat\.com/.test(
        host
      )
    ) {
      if (!u.searchParams.has("page")) {
        u.searchParams.set("page", "all");
      }
    } else if (/detik\.com|cnnindonesia\.com|cnbcindonesia\.com/.test(host)) {
      if (!u.searchParams.has("single")) {
        u.searchParams.set("single", "1");
      }
    }
    return u.toString();
  }

  /**
   * Membersihkan baris gangguan khas portal berita ("Baca Juga:", iklan, kredit foto pendek, navigasi)
   */
  function cleanParagraphs(lines) {
    const noisePatterns = [
      /^baca\s+juga\s*:/i,
      /^simak\s+juga\s*:/i,
      /^lihat\s+juga\s*:/i,
      /^artikel\s+terkait/i,
      /^berita\s+terkait/i,
      /^pilihan\s+editor/i,
      /^advertisement$/i,
      /^iklan$/i,
      /^scroll\s+untuk\s+melanjutkan/i,
      /^lanjutkan\s+membaca/i,
      /^follow\s+whatsapp\s+channel/i,
      /^ikuti\s+whatsapp/i,
      /^share\s+ke\s+(facebook|twitter|whatsapp)/i
    ];

    const seen = new Set();
    const result = [];

    for (const rawLine of lines) {
      const line = String(rawLine || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!line || line.length < 3) continue;
      if (noisePatterns.some((re) => re.test(line))) continue;
      // Abaikan baris markdown link murni atau gambar markdown
      if (/^!\[.*?\]\(.*?\)$/.test(line)) continue;
      if (/^\[baca juga.*?\]\(.*?\)$/i.test(line)) continue;

      const key = line.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(line);
    }

    return result;
  }

  /**
   * Mengekstrak Judul & Badan Berita dari HTML mentah (khususnya IDN Times __NEXT_DATA__, JSON-LD, & <article>)
   */
  function parseArticleFromHtml(htmlString, sourceUrl) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, "text/html");

    let title = "";
    let bodyParagraphs = [];

    // 1. Cek JSON-LD (NewsArticle / Article)
    const ldScripts = doc.querySelectorAll('script[type="application/ld+json"]');
    ldScripts.forEach((sc) => {
      try {
        const parsed = JSON.parse(sc.textContent || "{}");
        const items = Array.isArray(parsed)
          ? parsed
          : parsed["@graph"] && Array.isArray(parsed["@graph"])
          ? parsed["@graph"]
          : [parsed];
        items.forEach((it) => {
          const t = String(it["@type"] || "");
          if (/Article|NewsArticle|ReportageNewsArticle/i.test(t)) {
            if (!title && it.headline) title = String(it.headline).trim();
            if (it.articleBody && String(it.articleBody).trim().length > 180) {
              const splitBody = String(it.articleBody)
                .split(/\n+/)
                .map((s) => s.trim())
                .filter(Boolean);
              if (splitBody.length > bodyParagraphs.length) {
                bodyParagraphs = splitBody;
              }
            }
          }
        });
      } catch (_) {
        // Lewati JSON-LD yang rusak
      }
    });

    // 2. Cek __NEXT_DATA__ (Digunakan oleh IDN Times modern & portal berbasis Next.js)
    const nextScript = doc.getElementById("__NEXT_DATA__");
    if (nextScript) {
      try {
        const nextJson = JSON.parse(nextScript.textContent || "{}");
        const extracted = huntNextDataArticle(nextJson);
        if (!title && extracted.title) title = extracted.title;
        if (
          extracted.paragraphs.length > 0 &&
          extracted.paragraphs.join(" ").length > bodyParagraphs.join(" ").length
        ) {
          bodyParagraphs = extracted.paragraphs;
        }
      } catch (_) {
        // Lewati bila bukan JSON standar
      }
    }

    // 3. Judul fallback dari H1 atau OpenGraph
    if (!title) {
      const h1 = doc.querySelector("h1");
      const ogTitle = doc.querySelector('meta[property="og:title"]');
      title =
        (h1 && h1.textContent.trim()) ||
        (ogTitle && (ogTitle.getAttribute("content") || "").trim()) ||
        (doc.title || "").replace(/\s*[\|\-]\s*IDN Times.*$/i, "").trim();
    }

    // 4. Ekstraksi DOM Artikel (mengambil subjudul poin IDN Times h2/h3 + paragraf p + list item)
    const domParas = extractDomArticleParagraphs(doc, title);
    if (domParas.join(" ").length > bodyParagraphs.join(" ").length) {
      bodyParagraphs = domParas;
    }

    const cleanedBody = cleanParagraphs(bodyParagraphs);
    if (!title && cleanedBody.length === 0) {
      throw new Error("Konten artikel tidak ditemukan pada halaman tersebut.");
    }

    return {
      title: title || "Judul Berita",
      body: cleanedBody.join("\n\n"),
      url: sourceUrl
    };
  }

  /**
   * Menelusuri objek __NEXT_DATA__ untuk mencari field konten artikel HTML/teks (khas IDN Times)
   */
  function huntNextDataArticle(rootObj) {
    let bestTitle = "";
    let htmlChunks = [];

    function walk(node, depth) {
      if (!node || depth > 9) return;
      if (Array.isArray(node)) {
        node.forEach((child) => walk(child, depth + 1));
        return;
      }
      if (typeof node === "object") {
        if (
          !bestTitle &&
          typeof node.title === "string" &&
          node.title.length > 20 &&
          (node.slug || node.content || node.article || node.excerpt || node.published_at)
        ) {
          bestTitle = node.title.trim();
        }
        for (const key of Object.keys(node)) {
          const val = node[key];
          if (
            typeof val === "string" &&
            /content|body|description|text/i.test(key) &&
            val.length > 140 &&
            (/<p[\s>]/i.test(val) || val.split(/\s+/).length > 25)
          ) {
            htmlChunks.push(val);
          } else if (typeof val === "object" && val !== null) {
            walk(val, depth + 1);
          }
        }
      }
    }

    walk(rootObj, 0);

    const paragraphs = [];
    if (htmlChunks.length > 0) {
      const parser = new DOMParser();
      htmlChunks.forEach((chunk) => {
        if (/<[a-z][\s\S]*>/i.test(chunk)) {
          const frag = parser.parseFromString(chunk, "text/html");
          frag
            .querySelectorAll("h2, h3, p, li")
            .forEach((el) => {
              const t = (el.textContent || "").replace(/\s+/g, " ").trim();
              if (t.length >= 12) paragraphs.push(t);
            });
        } else {
          chunk
            .split(/\n+/)
            .map((s) => s.trim())
            .filter((s) => s.length >= 20)
            .forEach((s) => paragraphs.push(s));
        }
      });
    }

    return { title: bestTitle, paragraphs };
  }

  /**
   * Ekstraksi bersih dari elemen DOM <article> atau kontainer berita utama
   */
  function extractDomArticleParagraphs(doc, knownTitle) {
    const clone = doc.cloneNode(true);
    clone
      .querySelectorAll(
        "script, style, noscript, nav, header, footer, aside, form, iframe, svg, button, .baca-juga, .read-also, .related-articles, .ads, .advertisement, .tags, .share, .author-bio"
      )
      .forEach((el) => el.remove());

    const selectors = [
      "article.article-content-body",
      ".article-content-body__item-content",
      '[data-testid="article-content"]',
      ".read__content",
      ".detail__body-text",
      ".txt-article",
      "article",
      "main"
    ];

    let container = null;
    for (const sel of selectors) {
      const found = clone.querySelector(sel);
      if (found && (found.textContent || "").trim().length > 250) {
        container = found;
        break;
      }
    }
    if (!container) container = clone.body;
    if (!container) return [];

    const blocks = [];
    container.querySelectorAll("h2, h3, p, li").forEach((el) => {
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!text) return;
      if (knownTitle && text.toLowerCase() === knownTitle.toLowerCase()) return;
      const isSubhead = el.tagName === "H2" || el.tagName === "H3";
      if (isSubhead && text.length >= 6 && text.length <= 160) {
        blocks.push(text);
      } else if (text.length >= 28) {
        blocks.push(text);
      }
    });

    return blocks;
  }

  /**
   * Mem-parsing output Markdown dari Jina Reader (r.jina.ai) menjadi Judul + Badan Berita Bersih
   */
  function parseJinaReaderMarkdown(rawMd, sourceUrl) {
    const lines = rawMd.split(/\r?\n/);
    let title = "";
    const contentLines = [];
    let startedContent = false;

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;

      if (line.startsWith("Title:")) {
        title = line
          .replace(/^Title:\s*/i, "")
          .replace(/\s*[\|\-]\s*IDN Times.*$/i, "")
          .trim();
        continue;
      }
      if (
        line.startsWith("URL Source:") ||
        line.startsWith("Published Time:") ||
        line.startsWith("Markdown Content:")
      ) {
        if (line.startsWith("Markdown Content:")) startedContent = true;
        continue;
      }

      // Lewati menu navigasi pendek sebelum isi artikel dimulai
      if (!startedContent && line.startsWith("* [")) continue;

      // Bersihkan format markdown link [teks](url) -> teks
      let cleaned = line
        .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/^#{1,4}\s*/, "")
        .trim();

      if (!cleaned) continue;
      if (title && cleaned.toLowerCase() === title.toLowerCase()) {
        startedContent = true;
        continue;
      }
      // Hanya ambil kalimat bermakna atau subjudul bernomor (seperti "1. Aturan kapasitas...")
      if (
        cleaned.length >= 35 ||
        /^\d+\.\s+\S+/.test(cleaned)
      ) {
        startedContent = true;
        contentLines.push(cleaned);
      }
    }

    const finalParas = cleanParagraphs(contentLines);
    if (finalParas.length === 0) {
      throw new Error("Isi berita kosong dari pembaca URL.");
    }

    return {
      title: title || finalParas[0],
      body: finalParas.join("\n\n"),
      url: sourceUrl
    };
  }

  /**
   * Fungsi Utama: Mengambil Judul & Badan Berita dari URL dengan 4 Lapisan Fallback Otomatis
   */
  async function extractArticleFromUrl(rawUrl) {
    const targetUrl = normalizeNewsUrl(rawUrl);
    const errors = [];

    // LAPIS 0: Bila berjalan lewat Jalankan_Studio.bat (server.py lokal), panggil endpoint langsung bebas CORS
    if (
      window.location.protocol.startsWith("http") &&
      (window.location.hostname === "127.0.0.1" ||
        window.location.hostname === "localhost")
    ) {
      try {
        const localResp = await fetch(
          `/api/extract?url=${encodeURIComponent(targetUrl)}`
        );
        if (localResp.ok) {
          const data = await localResp.json();
          if (data && data.html) {
            const parsed = parseArticleFromHtml(data.html, targetUrl);
            if (parsed.body && parsed.body.length > 150) {
              return formatSingleBoxArticle(parsed);
            }
          }
        }
      } catch (e) {
        errors.push("LocalServer: " + e.message);
      }
    }

    // LAPIS 1: Jina Reader (CORS aktif, sangat andal untuk situs berita Next.js seperti IDN Times)
    try {
      const jinaResp = await fetch(`https://r.jina.ai/${targetUrl}`, {
        headers: { Accept: "text/plain" }
      });
      if (jinaResp.ok) {
        const mdText = await jinaResp.text();
        const parsed = parseJinaReaderMarkdown(mdText, targetUrl);
        if (parsed.body && parsed.body.length > 150) {
          return formatSingleBoxArticle(parsed);
        }
      }
    } catch (e) {
      errors.push("JinaReader: " + e.message);
    }

    // LAPIS 2: AllOrigins Raw HTML Proxy -> JSON-LD + __NEXT_DATA__ + <article> DOM Parser
    try {
      const aoResp = await fetch(
        `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`
      );
      if (aoResp.ok) {
        const htmlText = await aoResp.text();
        const parsed = parseArticleFromHtml(htmlText, targetUrl);
        if (parsed.body && parsed.body.length > 150) {
          return formatSingleBoxArticle(parsed);
        }
      }
    } catch (e) {
      errors.push("AllOrigins: " + e.message);
    }

    // LAPIS 2B: AllOrigins JSON Wrapper (Sangat stabil untuk GitHub Pages HTTPS)
    try {
      const aoJsonResp = await fetch(
        `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`
      );
      if (aoJsonResp.ok) {
        const aoData = await aoJsonResp.json();
        if (aoData && aoData.contents) {
          const parsed = parseArticleFromHtml(aoData.contents, targetUrl);
          if (parsed.body && parsed.body.length > 150) {
            return formatSingleBoxArticle(parsed);
          }
        }
      }
    } catch (e) {
      errors.push("AllOriginsGet: " + e.message);
    }

    // LAPIS 3: CodeTabs Proxy -> HTML Parser
    try {
      const ctResp = await fetch(
        `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(
          targetUrl
        )}`
      );
      if (ctResp.ok) {
        const htmlText = await ctResp.text();
        const parsed = parseArticleFromHtml(htmlText, targetUrl);
        if (parsed.body && parsed.body.length > 150) {
          return formatSingleBoxArticle(parsed);
        }
      }
    } catch (e) {
      errors.push("CodeTabs: " + e.message);
    }

    throw new Error(
      "Gagal menarik isi link secara otomatis (diblokir proteksi situs/koneksi). Anda dapat membuka link tersebut lalu salin-tempel teksnya langsung ke kotak artikel."
    );
  }

  function formatSingleBoxArticle(parsed) {
    const cleanTitle = (parsed.title || "").trim();
    const cleanBody = (parsed.body || "").trim();
    const combined = cleanTitle ? `${cleanTitle}\n\n${cleanBody}` : cleanBody;
    return {
      title: cleanTitle,
      body: cleanBody,
      combinedText: combined
    };
  }

  window.ExplainerUrlExtractor = {
    normalizeNewsUrl,
    extractArticleFromUrl,
    parseArticleFromHtml
  };
})();
