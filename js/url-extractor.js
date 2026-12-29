/**
 * NASKAH EXPLAINER STUDIO — PENARIK PRESISI 100% IDN TIMES & PORTAL BERITA
 * Terverifikasi langsung terhadap DOM asli & Jina Markdown IDN Times:
 * - Judul: h1[data-testid="title-article"] (atau Title: dari Jina Reader)
 * - Body: #article-description p.article-text & #article-listicle (h2 poin bernomor & p.article-text)
 * - Pada mode proxy Jina Reader (GitHub Pages):
 *   * Mengunci titik awal tepat di paragraf dateline "<Kota>, IDN Times -"
 *     (otomatis membuang 1. Home / 2. News / 3. World, tanggal, caption foto, dan kotak AI "Intinya Sih")
 *   * Berhenti total sebelum "This article is written by...", "Share Article", "Curated For You", "Topics", "Dunia Lagi Banyak Cerita", dll.
 *   * Membersihkan pola heading listicle khas IDN Times ("1. ## 1. Judul Poin" -> "1. Judul Poin")
 *   * Membuang seluruh baris kartu link/iklan/kredit foto.
 */
(function () {
  "use strict";

  function normalizeSpaces(str) {
    return String(str || "")
      .replace(/[\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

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

  function isIdnTimesUrl(urlStr) {
    return /idntimes\.com/i.test(String(urlStr || ""));
  }

  /**
   * Batas keras akhir badan artikel IDN Times (begitu menyentuh salah satu baris ini, BERHENTI TOTAL)
   */
  function isEndOfArticleBoundary(text) {
    const t = normalizeSpaces(text);
    return /^(this\s+article\s+is\s+written\s+by\b|share\s+article\b|bagikan\s+artikel\b|curated\s+for\s+you\b|topics?\b|topik\b|tags?\b|editorial\s+team\b|editor\b|penulis\s*:|verified\s+writer\b|dunia\s+lagi\s+banyak\s+cerita\b|related\s+articles?\b|artikel\s+terkait\b|berita\s+terkini\b|berita\s+terkait\b|trending\s+in\b|trending\s+topics?\b|rekomendasi\b|tonton\s+lebih\s+seru\b|more\s+from\s+idn\b|follow\s+us\b|digital\s+media\b|komentar\b|©\s*\d{4})/i.test(
      t
    );
  }

  function isJunkOrCaptionLine(line, knownTitle) {
    const t = normalizeSpaces(line);
    if (!t || t.length < 4) return true;
    if (knownTitle && t.toLowerCase() === knownTitle.toLowerCase()) return true;
    if (/https?:\/\/\S+|www\.\S+/i.test(t)) return true;
    if (/^\d+\.?$/.test(t)) return true;

    const junkPatterns = [
      /^home\s*[>»\/]/i,
      /^for\s+you$/i,
      /^intinya\s+sih$/i,
      /this\s+section\s+summary\s+was\s+ai-assisted/i,
      /this\s+article\s+is\s+written\s+by/i,
      /take\s+a\s+deeper\s+read\b/i,
      /\bread\s+article$/i,
      /^(?:baca|simak|lihat|cek|intip)\s+juga\b/i,
      /^baca\s+artikel\s+idn\s+times\s+lainnya/i,
      /^\d{1,2}\s+[a-zA-Z]+\s+\d{4}\s*,?\s*\d{1,2}[:.]\d{2}\s*(wib|wita|wit)?$/i,
      /^\d+\s+min\s+read$/i,
      /^(news|channel|add us on google|install|masuk\/daftar|daftar|see more)$/i,
      /^advertisement\b/i,
      /^iklan$/i,
      /^(?:sumber|kredit|keterangan)\s*(?:foto|video|gambar|ilustrasi|data)?\s*[:\-]/i,
      // Kredit foto/video di ujung baris seperti "(IDN Times/Sandy Firdaus)", "(unsplash.com/Akbar Nemati)", "(pexels.com/...)", "(commons.wikimedia.org/...)"
      /\((?:idn\s*times|antara|dok\.?|istimewa|foto|sumber|instagram|twitter|x\.com|tiktok|youtube|reuters|ap\s*photo|afp|getty|freepik|unsplash(?:\.com)?|pexels(?:\.com)?|commons\.wikimedia\.org|shutterstock)[^)]*\)\s*\.?$/i,
      /microdrama\s+korea|ada\s+episode\s+gratis\s+tiap\s+hari|download\s+sekarang/i
    ];

    return junkPatterns.some((re) => re.test(t));
  }

  function cleanAndDeduplicate(blocks, knownTitle) {
    const seen = new Set();
    const filtered = [];

    for (const item of blocks) {
      const text = normalizeSpaces(String(item.text || "").replace(/\*{1,3}/g, ""));
      if (isJunkOrCaptionLine(text, knownTitle)) continue;

      const key = text.toLowerCase();
      if (seen.has(key)) continue;

      if (item.type === "subhead") {
        if (/^\d+\.\s+\S+/.test(text)) {
          seen.add(key);
          filtered.push({ type: "subhead", text });
        }
      } else if (text.length >= 30 && text.split(/\s+/).length >= 5) {
        seen.add(key);
        filtered.push({ type: "para", text });
      }
    }

    const out = [];
    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i].type === "subhead") {
        if (i + 1 < filtered.length && filtered[i + 1].type === "para") {
          out.push(filtered[i].text);
        }
      } else {
        out.push(filtered[i].text);
      }
    }
    return out;
  }

  function extractAuthorFromJsonLd(doc) {
    let authorName = "";
    doc.querySelectorAll('script[type="application/ld+json"]').forEach((sc) => {
      if (authorName) return;
      try {
        const parsed = JSON.parse(sc.textContent || "{}");
        const items = Array.isArray(parsed)
          ? parsed
          : parsed["@graph"] && Array.isArray(parsed["@graph"])
          ? parsed["@graph"]
          : [parsed];
        for (const it of items) {
          if (/Article|NewsArticle|ReportageNewsArticle/i.test(String(it["@type"] || ""))) {
            const auth = Array.isArray(it.author) ? it.author[0] : it.author;
            if (auth && typeof auth === "object" && auth.name) {
              authorName = normalizeSpaces(auth.name);
              break;
            } else if (typeof auth === "string" && auth.trim()) {
              authorName = normalizeSpaces(auth);
              break;
            }
          }
        }
      } catch (_) {}
    });
    return authorName;
  }

  /**
   * 1. PARSER HTML ASLI IDN TIMES
   */
  function parseIdnTimesHtml(doc, sourceUrl) {
    const h1Exact =
      doc.querySelector('h1[data-testid="title-article"]') ||
      doc.querySelector("article h1, main h1, h1");
    const title = h1Exact
      ? normalizeSpaces(h1Exact.textContent)
          .replace(/\s*[\|\-]\s*IDN\s*Times.*$/i, "")
          .trim()
      : "";

    // Ambil nama reporter (area kotak hijau di bawah tanggal tayang)
    const authorEl = doc.querySelector(
      '[data-testid="author-article-1"], [data-testid^="author-article"], address a[href*="/author/"]'
    );
    const metaAuthor = doc.querySelector(
      'meta[name="author"], meta[name="content_creator_fullname"]'
    );
    const author =
      (authorEl && normalizeSpaces(authorEl.textContent)) ||
      (metaAuthor && normalizeSpaces(metaAuthor.getAttribute("content"))) ||
      extractAuthorFromJsonLd(doc) ||
      "";

    const collected = [];
    const exactNodes = doc.querySelectorAll(
      "#article-description p.article-text, #article-listicle h2, #article-listicle p.article-text"
    );

    if (exactNodes.length > 0) {
      exactNodes.forEach((el) => {
        if (
          el.closest(
            'figure, figcaption, [id*="baca_juga"], [class*="ads"], [id*="IDN_"]'
          )
        ) {
          return;
        }
        const txt = normalizeSpaces(el.textContent);
        if (!txt) return;
        if (el.tagName === "H2") {
          if (/^\d+\.\s+\S+/.test(txt) && el.querySelectorAll("a").length === 0) {
            collected.push({ type: "subhead", text: txt });
          }
        } else {
          collected.push({ type: "para", text: txt });
        }
      });
    } else {
      doc.querySelectorAll("p.article-text").forEach((p) => {
        const txt = normalizeSpaces(p.textContent);
        if (txt) collected.push({ type: "para", text: txt });
      });
    }

    const cleanLines = cleanAndDeduplicate(collected, title);
    if (!title && cleanLines.length === 0) {
      throw new Error("Konten artikel IDN Times tidak ditemukan.");
    }

    return {
      title: title || "Judul Berita",
      body: cleanLines.join("\n\n"),
      author,
      url: sourceUrl
    };
  }

  /**
   * 2. PARSER PRESISI JINA READER MARKDOWN (Untuk GitHub Pages menembus Cloudflare)
   */
  function parseJinaReaderMarkdown(rawMd, sourceUrl) {
    const lines = rawMd.split(/\r?\n/);
    let title = "";
    let author = "";
    const blocks = [];
    const isIdn = isIdnTimesUrl(sourceUrl);
    let startedBody = !isIdn;

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;

      if (line.startsWith("Title:")) {
        title = normalizeSpaces(line.slice(6))
          .replace(/\s*[\|\-]\s*IDN\s*Times.*$/i, "")
          .trim();
        continue;
      }
      if (/^(URL Source|Published Time|Markdown Content):/i.test(line)) {
        continue;
      }

      // Tangkap nama reporter tepat di header artikel sebelum isi berita dimulai: "[Nama Reporter](https://www.idntimes.com/author/...)"
      if (!startedBody && !author) {
        const authMatch = line.match(
          /^\[([^\]]+)\]\(https?:\/\/[^)]*idntimes\.com\/author\/[^)]+\)/i
        );
        if (authMatch && authMatch[1]) {
          author = normalizeSpaces(authMatch[1]);
          continue;
        }
      }

      // Buang baris gambar atau kartu link kosong/bergambar seperti "* [](https://...)" dan "* [![Image...](...)](...)"
      if (
        /^!?\[!\[/.test(line) ||
        /^\*\s*\[!\[/.test(line) ||
        /^\*\s*\[\]\(/.test(line) ||
        /^\[\]\(/.test(line) ||
        /^!\[[^\]]*\]\([^)]+\)\s*$/.test(line)
      ) {
        continue;
      }

      const cleanedNoImg = line.replace(/!\[[^\]]*\]\([^)]+\)/g, "");
      const linkMatches = Array.from(
        cleanedNoImg.matchAll(/\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g)
      );
      const linkedChars = linkMatches.reduce(
        (s, m) => s + normalizeSpaces(m[1]).length,
        0
      );

      // Bersihkan markdown: ubah link inline jadi teks polos, hapus heading listicle "1. ## 1. Judul" -> "1. Judul", dan hapus _italik_ / **bold**
      let plain = cleanedNoImg
        .replace(/\[([^\]]*)\]\([^)]+\)/g, "$1")
        .replace(/^\d+\.\s*#{1,6}\s*/, "")
        .replace(/^#{1,6}\s*/, "")
        .replace(/^\*\s+/, "")
        .replace(/\*{1,3}/g, "")
        .replace(/(^|\s)_([^_]+)_(?=\s|[.,!?;:]|$)/g, "$1$2");

      plain = normalizeSpaces(plain);
      if (!plain) continue;

      // Untuk IDN Times: mulai HANYA saat bertemu paragraf dateline "<Kota>, IDN Times -"
      if (!startedBody) {
        if (/\bIDN\s*Times\b\s*[\-–—]/i.test(plain.slice(0, 90))) {
          startedBody = true;
        } else {
          continue;
        }
      }

      // Berhenti total begitu menyentuh footer artikel / Curated For You / Topics / Editorial Team / Community Writers notice
      if (isEndOfArticleBoundary(plain)) {
        break;
      }

      // Buang seluruh baris yang mayoritas (> 40%) teksnya hyperlink
      const linkRatio = plain.length > 0 ? linkedChars / plain.length : 0;
      if (linkRatio > 0.4) {
        continue;
      }

      if (isJunkOrCaptionLine(plain, title)) {
        continue;
      }

      const isSubheadPattern =
        (/^\d+\.\s*#{1,6}\s+/.test(line) || /^#{2,4}\s+\d+\.\s+/.test(line)) ||
        (/^\d+\.\s+\S+/.test(plain) &&
          linkedChars === 0 &&
          plain.length < 130 &&
          !/[.!?]$/.test(plain));

      if (isSubheadPattern) {
        blocks.push({ type: "subhead", text: plain });
      } else {
        blocks.push({ type: "para", text: plain });
      }
    }

    const cleanLines = cleanAndDeduplicate(blocks, title);
    if (cleanLines.length === 0) {
      throw new Error("Isi berita tidak ditemukan pada link tersebut.");
    }

    return {
      title: title || cleanLines[0],
      body: cleanLines.join("\n\n"),
      author,
      url: sourceUrl
    };
  }

  function parseGenericNewsHtml(doc, sourceUrl) {
    const h1 = doc.querySelector("h1");
    const og = doc.querySelector('meta[property="og:title"]');
    const title =
      (h1 && normalizeSpaces(h1.textContent)) ||
      (og && normalizeSpaces(og.getAttribute("content"))) ||
      "Judul Berita";

    const cleanDoc = doc.cloneNode(true);
    cleanDoc
      .querySelectorAll(
        "script, style, noscript, nav, header, footer, aside, form, iframe, svg, button, figure, figcaption, picture, video, .baca-juga, .read-also, .related, .ads, .advertisement, .tags, .share, .author"
      )
      .forEach((el) => el.remove());

    const container =
      cleanDoc.querySelector(
        '[itemprop="articleBody"], .read__content, .detail__body-text, .txt-article, article'
      ) || cleanDoc.body;

    const blocks = [];
    if (container) {
      for (const el of Array.from(container.querySelectorAll("p"))) {
        const txt = normalizeSpaces(el.textContent);
        if (!txt) continue;
        if (isEndOfArticleBoundary(txt)) break;
        const linkChars = Array.from(el.querySelectorAll("a")).reduce(
          (sum, a) => sum + normalizeSpaces(a.textContent).length,
          0
        );
        if (txt.length > 0 && linkChars / txt.length > 0.4) continue;
        blocks.push({ type: "para", text: txt });
      }
    }

    const metaAuth = doc.querySelector('meta[name="author"], [rel="author"]');
    const author =
      (metaAuth &&
        normalizeSpaces(
          metaAuth.getAttribute("content") || metaAuth.textContent
        )) ||
      extractAuthorFromJsonLd(doc) ||
      "";

    const cleanLines = cleanAndDeduplicate(blocks, title);
    return {
      title,
      body: cleanLines.join("\n\n"),
      author,
      url: sourceUrl
    };
  }

  function parseArticleFromHtml(htmlString, sourceUrl) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, "text/html");
    if (isIdnTimesUrl(sourceUrl)) {
      return parseIdnTimesHtml(doc, sourceUrl);
    }
    return parseGenericNewsHtml(doc, sourceUrl);
  }

  async function extractArticleFromUrl(rawUrl) {
    const targetUrl = normalizeNewsUrl(rawUrl);

    // 1. Server Lokal Python (bila dibuka lewat shortcut Desktop http://127.0.0.1:8765)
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
            if (parsed.body && parsed.body.length > 80) {
              return formatSingleBoxArticle(parsed);
            }
          }
        }
      } catch (_) {}
    }

    // 2. Di GitHub Pages: Jina Reader (Cepat & Menembus Cloudflare)
    try {
      const jinaResp = await fetch(`https://r.jina.ai/${targetUrl}`, {
        headers: { Accept: "text/plain" }
      });
      if (jinaResp.ok) {
        const mdText = await jinaResp.text();
        const parsed = parseJinaReaderMarkdown(mdText, targetUrl);
        if (parsed.body && parsed.body.length > 80) {
          return formatSingleBoxArticle(parsed);
        }
      }
    } catch (_) {}

    // 3. Fallback Proxy HTML untuk situs berita selain IDN Times
    const htmlProxies = [
      async () => {
        const r = await fetch(
          `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`
        );
        if (!r.ok) return null;
        const d = await r.json();
        return d && d.contents ? d.contents : null;
      },
      async () => {
        const r = await fetch(
          `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(
            targetUrl
          )}`
        );
        return r.ok ? await r.text() : null;
      }
    ];

    for (const fetchHtml of htmlProxies) {
      try {
        const htmlText = await fetchHtml();
        if (htmlText && htmlText.length > 500) {
          const parsed = parseArticleFromHtml(htmlText, targetUrl);
          if (parsed.body && parsed.body.length > 80) {
            return formatSingleBoxArticle(parsed);
          }
        }
      } catch (_) {}
    }

    throw new Error(
      "Gagal menarik berita secara otomatis. Silakan salin judul dan isi berita langsung ke kotak artikel."
    );
  }

  function formatSingleBoxArticle(parsed) {
    const cleanTitle = normalizeSpaces(parsed.title);
    const cleanBody = String(parsed.body || "").trim();
    const cleanAuthor = normalizeSpaces(parsed.author || "");
    return {
      title: cleanTitle,
      body: cleanBody,
      author: cleanAuthor,
      combinedText: cleanTitle ? `${cleanTitle}\n\n${cleanBody}` : cleanBody
    };
  }

  window.ExplainerUrlExtractor = {
    normalizeNewsUrl,
    extractArticleFromUrl,
    parseArticleFromHtml,
    parseJinaReaderMarkdown
  };
})();
