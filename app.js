(function () {
  "use strict";

  const items = typeof VIDEOS !== "undefined" && Array.isArray(VIDEOS) ? VIDEOS : [];
  const config = typeof SITE_CONFIG !== "undefined" && SITE_CONFIG ? SITE_CONFIG : {};
  const CACHE_PREFIX = "thumb_archive_meta_v1:";

  const galleryGrid = document.getElementById("gallery-grid");
  const galleryControls = document.getElementById("gallery-controls");
  const genreFiltersEl = document.getElementById("genre-filters");
  const sortButtons = Array.from(document.querySelectorAll(".sort-btn"));
  const galleryEmpty = document.getElementById("gallery-empty");
  const worksCount = document.getElementById("works-count");

  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalPrevBtn = document.getElementById("modal-prev");
  const modalNextBtn = document.getElementById("modal-next");
  const modalMediaWrap = document.querySelector(".modal-media-wrap");
  const modalImage = document.getElementById("modal-image");
  const modalImageFallback = document.getElementById("modal-image-fallback");
  const modalDate = document.getElementById("modal-date");
  const modalCounter = document.getElementById("modal-counter");
  const modalTitle = document.getElementById("modal-title");
  const modalGenres = document.getElementById("modal-genres");
  const modalMemo = document.getElementById("modal-memo");
  const modalWatchBtn = document.getElementById("modal-watch-btn");
  const modalWatchLabel = document.getElementById("modal-watch-label");

  let currentStateIndex = -1;
  let activeGenre = "all";
  let sortOrder = "newest";
  let visibleIndices = [];
  let lastFocusedElement = null;
  let touchStartX = 0;
  let touchStartY = 0;

  const states = [];
  const cardRefs = [];

  /**
   * 文字列を安全にトリミングして返す
   */
  function cleanStr(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  /**
   * ジャンル配列を安全に正規化する（未設定や文字列でもエラーにしない）
   */
  function normalizeGenres(rawGenres) {
    const source = Array.isArray(rawGenres)
      ? rawGenres
      : typeof rawGenres === "string" && rawGenres.trim()
      ? [rawGenres]
      : [];

    const seen = new Set();
    const normalized = [];
    source.forEach((item) => {
      const label = cleanStr(item);
      if (label && !seen.has(label)) {
        seen.add(label);
        normalized.push(label);
      }
    });
    return normalized;
  }

  /**
   * 日付文字列から比較用UTCタイムスタンプ(ms)を算出する（無効・空欄は null）
   */
  function parseDateTimestamp(dateStr) {
    const text = cleanStr(dateStr);
    if (!text) return null;

    const ymdMatch = text.match(/(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
    if (ymdMatch) {
      const y = Number(ymdMatch[1]);
      const m = Number(ymdMatch[2]);
      const d = Number(ymdMatch[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return Date.UTC(y, m - 1, d);
      }
    }

    const parsed = Date.parse(text);
    return Number.isNaN(parsed) ? null : parsed;
  }

  /**
   * YouTube サムネイルURLを生成する
   */
  function buildYouTubeThumbUrl(videoId, quality) {
    return `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/${quality}.jpg`;
  }

  /**
   * 動画URLからサービス種別と動画IDを抽出する
   */
  function parseVideoSource(rawUrl, fallbackYtId) {
    const url = cleanStr(rawUrl);

    if (url) {
      // YouTube URL 判定 (watch, youtu.be, shorts, live, embed)
      const ytMatch = url.match(
        /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
      );
      if (ytMatch) {
        return {
          type: "youtube",
          sourceId: ytMatch[1],
          videoUrl: url
        };
      }

      // ニコニコ動画 URL 判定 (nicovideo.jp/watch/smXXXX, nico.ms/smXXXX)
      const nicoMatch = url.match(/(?:nicovideo\.jp\/watch|nico\.ms)\/([a-z]{0,2}\d+)/i);
      if (nicoMatch) {
        return {
          type: "nicovideo",
          sourceId: nicoMatch[1],
          videoUrl: url
        };
      }

      // Vimeo URL 判定
      const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
      if (vimeoMatch) {
        return {
          type: "vimeo",
          sourceId: vimeoMatch[1],
          videoUrl: url
        };
      }

      return {
        type: "other",
        sourceId: "",
        videoUrl: url
      };
    }

    // URL未指定だが従来の id がある場合
    const ytId = cleanStr(fallbackYtId);
    if (ytId) {
      return {
        type: "youtube",
        sourceId: ytId,
        videoUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(ytId)}`
      };
    }

    return {
      type: "none",
      sourceId: "",
      videoUrl: ""
    };
  }

  /**
   * 日付文字列を YYYY.MM.DD 形式に整形する
   */
  function formatDateString(rawDate) {
    const text = cleanStr(rawDate);
    if (!text) return "";

    // YYYY-MM-DD または YYYY/MM/DD が先頭に含まれる場合（タイムゾーンずれを防ぐため数値直接抽出）
    const ymdMatch = text.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (ymdMatch) {
      const y = ymdMatch[1];
      const m = ymdMatch[2].padStart(2, "0");
      const d = ymdMatch[3].padStart(2, "0");
      return `${y}.${m}.${d}`;
    }

    const parsed = new Date(text);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      return `${y}.${m}.${d}`;
    }

    return text;
  }

  /**
   * 動画URLに応じたボタンラベルを返す
   */
  function getWatchButtonLabel(url) {
    const lower = url.toLowerCase();
    if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
      return "YouTubeで見る";
    }
    if (lower.includes("nicovideo.jp") || lower.includes("nico.ms")) {
      return "ニコニコ動画で見る";
    }
    if (lower.includes("vimeo.com")) {
      return "Vimeoで見る";
    }
    return "動画を見る";
  }

  /**
   * localStorage キャッシュの読み書き
   */
  function readCache(url) {
    const hours = typeof config.cacheHours === "number" ? config.cacheHours : 24;
    if (!url || hours <= 0) return null;

    try {
      const raw = window.localStorage.getItem(CACHE_PREFIX + url);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const maxAgeMs = hours * 60 * 60 * 1000;
      if (!parsed.timestamp || Date.now() - parsed.timestamp > maxAgeMs) {
        window.localStorage.removeItem(CACHE_PREFIX + url);
        return null;
      }
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function writeCache(url, data) {
    const hours = typeof config.cacheHours === "number" ? config.cacheHours : 24;
    if (!url || hours <= 0) return;

    try {
      const payload = {
        timestamp: Date.now(),
        title: cleanStr(data.title),
        date: cleanStr(data.date),
        thumbnailUrl: cleanStr(data.thumbnailUrl),
        thumbnailFallbackUrl: cleanStr(data.thumbnailFallbackUrl)
      };
      window.localStorage.setItem(CACHE_PREFIX + url, JSON.stringify(payload));
    } catch (_err) {
      // ストレージ制限環境では無視
    }
  }

  /**
   * タイムアウト付き fetch
   */
  async function fetchWithTimeout(url, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response;
    } finally {
      window.clearTimeout(timer);
    }
  }

  /**
   * CORSプロキシ経由でテキストを取得する
   */
  async function fetchTextViaProxy(targetUrl) {
    const proxies = Array.isArray(config.corsProxyUrls) ? config.corsProxyUrls : [];
    for (const proxyBase of proxies) {
      const base = cleanStr(proxyBase);
      if (!base) continue;
      try {
        const requestUrl = `${base}${encodeURIComponent(targetUrl)}`;
        const res = await fetchWithTimeout(requestUrl, 9000);
        const text = await res.text();
        if (text && text.length > 0) {
          return text;
        }
      } catch (_err) {
        // 次のプロキシ候補を試す
      }
    }
    return "";
  }

  /**
   * HTML文字列から OGP / meta / JSON-LD 情報を抽出する
   */
  function extractMetadataFromHtml(htmlText, baseUrl) {
    const result = { title: "", date: "", thumbnailUrl: "" };
    if (!htmlText) return result;

    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, "text/html");

      // タイトル候補
      const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content");
      const twTitle = doc.querySelector('meta[name="twitter:title"]')?.getAttribute("content");
      const metaTitle = doc.querySelector('meta[name="title"]')?.getAttribute("content");
      const docTitle = doc.querySelector("title")?.textContent;
      result.title = cleanStr(ogTitle || twTitle || metaTitle || docTitle || "");

      // サムネイル候補
      const ogImage = doc.querySelector('meta[property="og:image"]')?.getAttribute("content");
      const twImage = doc.querySelector('meta[name="twitter:image"]')?.getAttribute("content");
      const rawImage = cleanStr(ogImage || twImage || "");
      if (rawImage) {
        try {
          result.thumbnailUrl = new URL(rawImage, baseUrl).href;
        } catch (_err) {
          result.thumbnailUrl = rawImage;
        }
      }

      // 日付候補 (meta)
      const dateSelectors = [
        'meta[itemprop="datePublished"]',
        'meta[itemprop="uploadDate"]',
        'meta[property="article:published_time"]',
        'meta[name="publish_date"]',
        'meta[name="pubdate"]'
      ];
      for (const selector of dateSelectors) {
        const val = doc.querySelector(selector)?.getAttribute("content");
        if (cleanStr(val)) {
          result.date = formatDateString(val);
          break;
        }
      }

      // 日付候補 (time要素)
      if (!result.date) {
        const timeAttr = doc.querySelector("time[datetime]")?.getAttribute("datetime");
        if (cleanStr(timeAttr)) {
          result.date = formatDateString(timeAttr);
        }
      }

      // 日付・タイトル・画像の補完 (JSON-LD)
      const ldScripts = doc.querySelectorAll('script[type="application/ld+json"]');
      for (const scriptEl of ldScripts) {
        try {
          const parsed = JSON.parse(scriptEl.textContent);
          const entries = Array.isArray(parsed) ? parsed : [parsed];
          for (const entry of entries) {
            if (!entry || typeof entry !== "object") continue;
            if (!result.date && (entry.uploadDate || entry.datePublished)) {
              result.date = formatDateString(entry.uploadDate || entry.datePublished);
            }
            if (!result.title && entry.name) {
              result.title = cleanStr(entry.name);
            }
            if (!result.thumbnailUrl && entry.thumbnailUrl) {
              const thumbVal = Array.isArray(entry.thumbnailUrl)
                ? entry.thumbnailUrl[0]
                : entry.thumbnailUrl;
              if (typeof thumbVal === "string") {
                result.thumbnailUrl = cleanStr(thumbVal);
              }
            }
          }
        } catch (_err) {
          // JSON-LD パース失敗時はスキップ
        }
      }
    } catch (_err) {
      // HTML パース失敗
    }

    return result;
  }

  /**
   * YouTube のメタデータを取得する
   */
  async function fetchYouTubeMetadata(ytId, watchUrl, needTitle, needDate) {
    const result = { title: "", date: "", thumbnailUrl: "", thumbnailFallbackUrl: "" };
    const apiKey = cleanStr(config.youtubeApiKey);

    // 1. YouTube Data API v3 (APIキー設定時)
    if (apiKey) {
      try {
        const endpoint =
          `https://www.googleapis.com/youtube/v3/videos?part=snippet` +
          `&id=${encodeURIComponent(ytId)}&key=${encodeURIComponent(apiKey)}`;
        const res = await fetchWithTimeout(endpoint);
        const data = await res.json();
        const snippet = data?.items?.[0]?.snippet;
        if (snippet) {
          result.title = cleanStr(snippet.title);
          result.date = formatDateString(snippet.publishedAt);
          return result;
        }
      } catch (_err) {
        // API失敗時は oEmbed / プロキシへフォールバック
      }
    }

    // 2. YouTube oEmbed (CORS対応・タイトル取得)
    if (needTitle) {
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
          `https://www.youtube.com/watch?v=${ytId}`
        )}&format=json`;
        const res = await fetchWithTimeout(oembedUrl);
        const data = await res.json();
        if (data?.title) {
          result.title = cleanStr(data.title);
        }
      } catch (_err) {
        // 失敗時はHTML取得で補完を試みる
      }
    }

    // 3. 投稿日またはタイトルがまだ不足している場合はプロキシ経由で watch ページのメタ情報を取得
    if ((needDate && !result.date) || (needTitle && !result.title)) {
      const targetUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(ytId)}`;
      const htmlText = await fetchTextViaProxy(targetUrl);
      if (htmlText) {
        const meta = extractMetadataFromHtml(htmlText, watchUrl);
        if (!result.title && meta.title) {
          result.title = meta.title.replace(/\s*-\s*YouTube$/i, "");
        }
        if (!result.date && meta.date) {
          result.date = meta.date;
        }
        // HTML内JSONに埋まっている publishDate / uploadDate を補完検索
        if (!result.date) {
          const dateMatch = htmlText.match(/"(?:publishDate|uploadDate)"\s*:\s*"(\d{4}-\d{2}-\d{2})/);
          if (dateMatch) {
            result.date = formatDateString(dateMatch[1]);
          }
        }
      }
    }

    return result;
  }

  /**
   * ニコニコ動画のメタデータを取得する (getthumbinfo XML -> HTMLフォールバック)
   */
  async function fetchNicovideoMetadata(nicoId, videoUrl) {
    const result = { title: "", date: "", thumbnailUrl: "", thumbnailFallbackUrl: "" };

    const apiUrl = `https://ext.nicovideo.jp/api/getthumbinfo/${encodeURIComponent(nicoId)}`;
    const xmlText = await fetchTextViaProxy(apiUrl);

    if (xmlText) {
      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");
        const root = xmlDoc.querySelector("nicovideo_thumb_response");
        if (root && root.getAttribute("status") === "ok") {
          const titleText = xmlDoc.querySelector("thumb > title")?.textContent;
          const dateText = xmlDoc.querySelector("thumb > first_retrieve")?.textContent;
          const thumbText = cleanStr(xmlDoc.querySelector("thumb > thumbnail_url")?.textContent);

          result.title = cleanStr(titleText);
          result.date = formatDateString(dateText);
          if (thumbText) {
            // 高画質版 (.L) を優先し、存在しない動画用に通常URLをフォールバックとして保持
            result.thumbnailUrl = thumbText.endsWith(".L") ? thumbText : `${thumbText}.L`;
            result.thumbnailFallbackUrl = thumbText;
          }
          return result;
        }
      } catch (_err) {
        // XMLパース失敗時はHTMLフォールバックへ
      }
    }

    // フォールバック: 動画ページHTMLから OGP / JSON-LD 抽出
    const htmlText = await fetchTextViaProxy(videoUrl);
    if (htmlText) {
      const meta = extractMetadataFromHtml(htmlText, videoUrl);
      result.title = meta.title.replace(/\s*-\s*ニコニコ動画$/i, "");
      result.date = meta.date;
      result.thumbnailUrl = meta.thumbnailUrl;
    }

    return result;
  }

  /**
   * Vimeo のメタデータを取得する (oEmbed CORS対応)
   */
  async function fetchVimeoMetadata(videoUrl) {
    const result = { title: "", date: "", thumbnailUrl: "", thumbnailFallbackUrl: "" };
    try {
      const endpoint = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(videoUrl)}`;
      const res = await fetchWithTimeout(endpoint);
      const data = await res.json();
      result.title = cleanStr(data.title);
      result.date = formatDateString(data.upload_date);
      result.thumbnailUrl = cleanStr(data.thumbnail_url);
    } catch (_err) {
      // 失敗時は空のまま
    }
    return result;
  }

  /**
   * その他URLのメタデータを OGP / JSON-LD から取得する
   */
  async function fetchGenericMetadata(videoUrl) {
    const htmlText = await fetchTextViaProxy(videoUrl);
    if (!htmlText) {
      return { title: "", date: "", thumbnailUrl: "", thumbnailFallbackUrl: "" };
    }
    const meta = extractMetadataFromHtml(htmlText, videoUrl);
    return {
      title: meta.title,
      date: meta.date,
      thumbnailUrl: meta.thumbnailUrl,
      thumbnailFallbackUrl: ""
    };
  }

  /**
   * 動画1件分の不足しているメタデータを URL 先から取得する
   */
  async function loadMetadataForState(index) {
    const state = states[index];
    if (!state || !state.videoUrl) return;

    const needTitle = !state.title;
    const needDate = !state.date;
    const needImage = !state.isCustomImage && state.sourceType !== "youtube";

    if (!needTitle && !needDate && !needImage) {
      return;
    }

    // キャッシュ確認
    const cached = readCache(state.videoUrl);
    if (cached) {
      let updatedFromCache = false;
      if (needTitle && cached.title) {
        state.title = cached.title;
        updatedFromCache = true;
      }
      if (needDate && cached.date) {
        state.date = formatDateString(cached.date);
        state.dateTimestamp = parseDateTimestamp(state.date);
        updatedFromCache = true;
      }
      if (needImage && cached.thumbnailUrl) {
        state.thumbnailUrl = cached.thumbnailUrl;
        state.thumbnailFallbackUrl = cleanStr(cached.thumbnailFallbackUrl);
        updatedFromCache = true;
      }
      if (updatedFromCache) {
        refreshCardUI(index, false);
        if (needDate && state.date) {
          applyFilterAndSort();
        } else if (currentStateIndex === index && !lightbox.hidden) {
          updateModalContent(index);
        }
      }
      // 必要な情報がキャッシュで全て埋まれば通信不要
      if (
        (!needTitle || state.title) &&
        (!needDate || state.date) &&
        (!needImage || state.thumbnailUrl)
      ) {
        return;
      }
    }

    state.isLoading = true;
    refreshCardUI(index, false);

    let fetched = { title: "", date: "", thumbnailUrl: "", thumbnailFallbackUrl: "" };

    try {
      if (state.sourceType === "youtube") {
        fetched = await fetchYouTubeMetadata(
          state.sourceId,
          state.videoUrl,
          needTitle && !state.title,
          needDate && !state.date
        );
      } else if (state.sourceType === "nicovideo") {
        fetched = await fetchNicovideoMetadata(state.sourceId, state.videoUrl);
      } else if (state.sourceType === "vimeo") {
        fetched = await fetchVimeoMetadata(state.videoUrl);
      } else {
        fetched = await fetchGenericMetadata(state.videoUrl);
      }
    } catch (_err) {
      state.fetchFailed = true;
    }

    state.isLoading = false;

    let dateUpdated = false;

    // 手動指定がある項目は上書きしない（常に手動指定を優先）
    if (needTitle && !state.title && fetched.title) {
      state.title = fetched.title;
    }
    if (needDate && !state.date && fetched.date) {
      state.date = formatDateString(fetched.date);
      state.dateTimestamp = parseDateTimestamp(state.date);
      dateUpdated = true;
    }
    if (needImage && !state.thumbnailUrl && fetched.thumbnailUrl) {
      state.thumbnailUrl = fetched.thumbnailUrl;
      state.thumbnailFallbackUrl = cleanStr(fetched.thumbnailFallbackUrl);
    }

    if (fetched.title || fetched.date || fetched.thumbnailUrl) {
      writeCache(state.videoUrl, fetched);
    } else {
      state.fetchFailed = true;
    }

    refreshCardUI(index, true);
    if (dateUpdated) {
      applyFilterAndSort();
    } else if (currentStateIndex === index && !lightbox.hidden) {
      updateModalContent(index);
    }
  }

  /**
   * 画像要素にサムネイルとフォールバック処理を適用する
   */
  function applyThumbnailToElement(imgEl, fallbackEl, wrapEl, state) {
    imgEl.onerror = null;
    imgEl.onload = null;
    imgEl.classList.remove("is-yt-hq");
    imgEl.dataset.fallbackTried = "false";
    wrapEl.classList.remove("is-loading");

    const titleForAlt = state.title || "動画サムネイル";
    imgEl.alt = titleForAlt;

    // 非同期取得待ち（YouTube以外でURL取得中）
    if (!state.thumbnailUrl && state.isLoading) {
      imgEl.removeAttribute("src");
      imgEl.hidden = true;
      fallbackEl.hidden = true;
      wrapEl.classList.add("is-loading");
      return;
    }

    if (!state.thumbnailUrl) {
      imgEl.removeAttribute("src");
      imgEl.hidden = true;
      fallbackEl.hidden = false;
      return;
    }

    imgEl.hidden = false;
    fallbackEl.hidden = true;

    const triggerFallback = () => {
      if (imgEl.dataset.fallbackTried === "true") return false;

      // YouTube maxresdefault -> hqdefault
      if (state.isYouTubeAuto && state.sourceId) {
        imgEl.dataset.fallbackTried = "true";
        imgEl.classList.add("is-yt-hq");
        imgEl.src = buildYouTubeThumbUrl(state.sourceId, "hqdefault");
        return true;
      }

      // ニコニコ動画 .L -> 通常サムネイルURL
      if (state.thumbnailFallbackUrl && imgEl.src !== state.thumbnailFallbackUrl) {
        imgEl.dataset.fallbackTried = "true";
        imgEl.src = state.thumbnailFallbackUrl;
        return true;
      }

      return false;
    };

    imgEl.onerror = () => {
      if (!triggerFallback()) {
        imgEl.hidden = true;
        fallbackEl.hidden = false;
      }
    };

    imgEl.onload = () => {
      // YouTube は maxresdefault が無い場合に 120x90 のダミー画像を返すことがあるため検知して切り替え
      if (
        state.isYouTubeAuto &&
        imgEl.dataset.fallbackTried !== "true" &&
        imgEl.naturalWidth === 120 &&
        imgEl.naturalHeight === 90
      ) {
        triggerFallback();
      }
    };

    if (imgEl.getAttribute("src") !== state.thumbnailUrl) {
      imgEl.src = state.thumbnailUrl;
    }
  }

  /**
   * カード1枚分の表示を state に合わせて更新する
   */
  function refreshCardUI(index, shouldReloadImage = true) {
    const state = states[index];
    const refs = cardRefs[index];
    if (!state || !refs) return;

    // タイトル表示
    if (state.title) {
      refs.titleEl.textContent = state.title;
      refs.titleEl.classList.remove("is-placeholder");
      refs.buttonEl.setAttribute("aria-label", `${state.title} を拡大表示`);
    } else if (state.isLoading) {
      refs.titleEl.textContent = "タイトルを取得中…";
      refs.titleEl.classList.add("is-placeholder");
      refs.buttonEl.setAttribute("aria-label", "動画を拡大表示");
    } else {
      refs.titleEl.textContent = state.videoUrl ? "タイトル未取得" : "無題の動画";
      refs.titleEl.classList.add("is-placeholder");
      refs.buttonEl.setAttribute("aria-label", `${refs.titleEl.textContent} を拡大表示`);
    }

    // 日付表示
    if (state.date) {
      refs.dateEl.textContent = state.date;
      refs.dateEl.hidden = false;
    } else {
      refs.dateEl.textContent = "";
      refs.dateEl.hidden = true;
    }

    // 画像更新
    if (shouldReloadImage || (!refs.imgEl.getAttribute("src") && state.thumbnailUrl) || state.isLoading) {
      applyThumbnailToElement(refs.imgEl, refs.fallbackEl, refs.frameEl, state);
    }
  }

  /**
   * ジャンル絞り込みボタンを生成する
   */
  function renderGenreFilters() {
    const genreSet = new Set();
    states.forEach((state) => {
      state.genres.forEach((genre) => genreSet.add(genre));
    });

    const allOptions = [{ value: "all", label: "すべて" }];
    genreSet.forEach((genre) => {
      allOptions.push({ value: genre, label: genre });
    });

    const fragment = document.createDocumentFragment();
    allOptions.forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      btn.dataset.genre = option.value;
      btn.textContent = option.label;
      const isActive = option.value === activeGenre;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));

      btn.addEventListener("click", () => {
        if (activeGenre === option.value) return;
        activeGenre = option.value;
        updateGenreButtonsUI();
        applyFilterAndSort();
      });

      fragment.appendChild(btn);
    });

    genreFiltersEl.replaceChildren(fragment);
  }

  function updateGenreButtonsUI() {
    const buttons = genreFiltersEl.querySelectorAll(".filter-btn");
    buttons.forEach((btn) => {
      const isActive = btn.dataset.genre === activeGenre;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function updateSortButtonsUI() {
    sortButtons.forEach((btn) => {
      const isActive = btn.dataset.sort === sortOrder;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  /**
   * 現在のジャンル絞り込みと並び順（新しい順／古い順）を一覧に反映する
   */
  function applyFilterAndSort() {
    const filtered = [];
    states.forEach((state, index) => {
      if (activeGenre === "all" || state.genres.includes(activeGenre)) {
        filtered.push(index);
      }
    });

    filtered.sort((a, b) => {
      const aTime = states[a].dateTimestamp;
      const bTime = states[b].dateTimestamp;

      if (aTime === null && bTime === null) return a - b;
      if (aTime === null) return 1;
      if (bTime === null) return -1;
      if (aTime === bTime) return a - b;

      return sortOrder === "newest" ? bTime - aTime : aTime - bTime;
    });

    visibleIndices = filtered;

    if (visibleIndices.length === 0) {
      galleryGrid.replaceChildren();
      galleryGrid.hidden = true;
      galleryEmpty.textContent = "選択したジャンルの動画はありません。";
      galleryEmpty.hidden = false;
    } else {
      galleryEmpty.hidden = true;
      galleryGrid.hidden = false;
      const fragment = document.createDocumentFragment();
      visibleIndices.forEach((idx) => {
        fragment.appendChild(cardRefs[idx].liEl);
      });
      galleryGrid.replaceChildren(fragment);
    }

    worksCount.textContent =
      activeGenre === "all"
        ? `${states.length} Works`
        : `${visibleIndices.length} / ${states.length} Works`;

    if (currentStateIndex !== -1 && !lightbox.hidden) {
      updateModalContent(currentStateIndex);
    }
  }

  /**
   * 初期状態配列の構築と一覧グリッド描画
   */
  function initGallery() {
    if (items.length === 0) {
      worksCount.textContent = "0 Works";
      galleryControls.hidden = true;
      galleryGrid.hidden = true;
      galleryEmpty.textContent = "表示する動画データが videos.js に登録されていません。";
      galleryEmpty.hidden = false;
      return;
    }

    items.forEach((video, index) => {
      const rawUrl = cleanStr(video.url) || cleanStr(video.customUrl);
      const source = parseVideoSource(rawUrl, video.id);
      const customImage = cleanStr(video.customImage);

      const isYouTubeAuto = !customImage && source.type === "youtube" && Boolean(source.sourceId);
      const initialThumb = customImage
        ? customImage
        : isYouTubeAuto
        ? buildYouTubeThumbUrl(source.sourceId, "maxresdefault")
        : "";

      const formattedDate = formatDateString(video.date);

      const state = {
        title: cleanStr(video.title),
        date: formattedDate,
        dateTimestamp: parseDateTimestamp(formattedDate),
        genres: normalizeGenres(video.genres),
        thumbnailUrl: initialThumb,
        thumbnailFallbackUrl: "",
        isCustomImage: Boolean(customImage),
        isYouTubeAuto: isYouTubeAuto,
        sourceType: source.type,
        sourceId: source.sourceId,
        videoUrl: source.videoUrl,
        memo: cleanStr(video.memo),
        isLoading: false,
        fetchFailed: false
      };

      states.push(state);

      // DOM構築
      const li = document.createElement("li");
      li.className = "gallery-item";

      const button = document.createElement("button");
      button.type = "button";
      button.className = "thumb-card";
      button.addEventListener("click", () => openModal(index));

      const frame = document.createElement("div");
      frame.className = "thumb-frame";

      const img = document.createElement("img");
      img.className = "thumb-img";
      img.loading = "lazy";
      img.decoding = "async";

      const fallback = document.createElement("div");
      fallback.className = "image-fallback";
      fallback.hidden = true;
      fallback.innerHTML = "<span>No Image</span>";

      frame.appendChild(img);
      frame.appendChild(fallback);

      const meta = document.createElement("div");
      meta.className = "thumb-meta";

      const title = document.createElement("h2");
      title.className = "thumb-title";

      const date = document.createElement("time");
      date.className = "thumb-date";

      meta.appendChild(title);
      meta.appendChild(date);

      button.appendChild(frame);
      button.appendChild(meta);
      li.appendChild(button);

      cardRefs.push({
        liEl: li,
        buttonEl: button,
        frameEl: frame,
        imgEl: img,
        fallbackEl: fallback,
        titleEl: title,
        dateEl: date
      });

      refreshCardUI(index, true);
    });

    renderGenreFilters();
    updateSortButtonsUI();
    applyFilterAndSort();

    // 不足メタデータがある動画を順次/並列取得
    items.forEach((_, index) => {
      loadMetadataForState(index);
    });
  }

  /**
   * 隣接するサムネイルを先読みしてモーダル切り替えを滑らかにする
   */
  function preloadAdjacent(stateIndex) {
    if (visibleIndices.length <= 1) return;
    const pos = visibleIndices.indexOf(stateIndex);
    if (pos === -1) return;
    const prevStateIdx = visibleIndices[(pos - 1 + visibleIndices.length) % visibleIndices.length];
    const nextStateIdx = visibleIndices[(pos + 1) % visibleIndices.length];
    [prevStateIdx, nextStateIdx].forEach((idx) => {
      const thumb = states[idx]?.thumbnailUrl;
      if (thumb) {
        const preloader = new Image();
        preloader.src = thumb;
      }
    });
  }

  /**
   * モーダルの中身を指定インデックスの動画で更新する
   */
  function updateModalContent(stateIndex) {
    const state = states[stateIndex];
    if (!state) return;

    currentStateIndex = stateIndex;

    applyThumbnailToElement(modalImage, modalImageFallback, modalMediaWrap, state);

    if (state.title) {
      modalTitle.textContent = state.title;
      modalTitle.classList.remove("is-placeholder");
    } else if (state.isLoading) {
      modalTitle.textContent = "タイトルを取得中…";
      modalTitle.classList.add("is-placeholder");
    } else {
      modalTitle.textContent = state.videoUrl ? "タイトル未取得" : "無題の動画";
      modalTitle.classList.add("is-placeholder");
    }

    if (state.date) {
      modalDate.textContent = state.date;
      modalDate.hidden = false;
    } else {
      modalDate.textContent = "";
      modalDate.hidden = true;
    }

    const pos = visibleIndices.indexOf(stateIndex);
    modalCounter.textContent = pos !== -1 ? `${pos + 1} / ${visibleIndices.length}` : "";

    if (state.genres.length > 0) {
      const genreFrag = document.createDocumentFragment();
      state.genres.forEach((genre) => {
        const tag = document.createElement("span");
        tag.className = "modal-genre-tag";
        tag.textContent = genre;
        genreFrag.appendChild(tag);
      });
      modalGenres.replaceChildren(genreFrag);
      modalGenres.hidden = false;
    } else {
      modalGenres.replaceChildren();
      modalGenres.hidden = true;
    }

    if (state.memo) {
      modalMemo.textContent = state.memo;
      modalMemo.hidden = false;
    } else {
      modalMemo.textContent = "";
      modalMemo.hidden = true;
    }

    if (state.videoUrl) {
      modalWatchBtn.href = state.videoUrl;
      modalWatchLabel.textContent = getWatchButtonLabel(state.videoUrl);
      modalWatchBtn.hidden = false;
    } else {
      modalWatchBtn.removeAttribute("href");
      modalWatchBtn.hidden = true;
    }

    const showNav = visibleIndices.length > 1 && pos !== -1;
    modalPrevBtn.hidden = !showNav;
    modalNextBtn.hidden = !showNav;

    preloadAdjacent(stateIndex);
  }

  /**
   * モーダルを開く
   */
  function openModal(stateIndex) {
    lastFocusedElement = document.activeElement;
    updateModalContent(stateIndex);

    lightbox.hidden = false;
    document.body.classList.add("modal-open");

    requestAnimationFrame(() => {
      lightbox.classList.add("is-visible");
      modalCloseBtn.focus();
    });
  }

  /**
   * モーダルを閉じる
   */
  function closeModal() {
    if (lightbox.hidden) return;

    lightbox.classList.remove("is-visible");
    document.body.classList.remove("modal-open");

    window.setTimeout(() => {
      if (!lightbox.classList.contains("is-visible")) {
        lightbox.hidden = true;
        modalImage.removeAttribute("src");
        currentStateIndex = -1;
        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
          lastFocusedElement.focus();
        }
      }
    }, 200);
  }

  function showPrev() {
    if (visibleIndices.length <= 1 || currentStateIndex === -1) return;
    const pos = visibleIndices.indexOf(currentStateIndex);
    if (pos === -1) return;
    const prevPos = (pos - 1 + visibleIndices.length) % visibleIndices.length;
    updateModalContent(visibleIndices[prevPos]);
  }

  function showNext() {
    if (visibleIndices.length <= 1 || currentStateIndex === -1) return;
    const pos = visibleIndices.indexOf(currentStateIndex);
    if (pos === -1) return;
    const nextPos = (pos + 1) % visibleIndices.length;
    updateModalContent(visibleIndices[nextPos]);
  }

  // Event Listeners
  sortButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextSort = btn.dataset.sort === "oldest" ? "oldest" : "newest";
      if (sortOrder === nextSort) return;
      sortOrder = nextSort;
      updateSortButtonsUI();
      applyFilterAndSort();
    });
  });

  modalCloseBtn.addEventListener("click", closeModal);
  lightboxBackdrop.addEventListener("click", closeModal);
  modalPrevBtn.addEventListener("click", showPrev);
  modalNextBtn.addEventListener("click", showNext);

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  });

  // モバイル向け左右スワイプ切り替え
  lightbox.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length === 1) {
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      }
    },
    { passive: true }
  );

  lightbox.addEventListener(
    "touchend",
    (event) => {
      if (lightbox.hidden || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx > 0) {
          showPrev();
        } else {
          showNext();
        }
      }
    },
    { passive: true }
  );

  initGallery();
})();
