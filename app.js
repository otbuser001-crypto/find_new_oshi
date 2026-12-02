/* No framework or server is required. All personal text is inserted as text. */
(() => {
  "use strict";
  try {
  const config = window.OTB_CONFIG || {};
  const isDemo = config.mode !== "live";
  if (!Array.isArray(window.OTB_PARTICIPANTS)) throw new Error("Participant data was not loaded");
  const source = Array.isArray(window.OTB_PARTICIPANTS) ? window.OTB_PARTICIPANTS : [];
  const byId = id => document.getElementById(id);
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = String(text);
    return element;
  };
  const icon = name => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const paths = {
      down: "m6 9 6 6 6-6",
      right: "m9 5 7 7-7 7",
      female: "M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 13v8M8 17h8",
      male: "M14 15a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM13 11l7-7M15 4h5v5"
    };
    path.setAttribute("d", paths[name] || paths.right);
    svg.append(path);
    return svg;
  };
  const safeProfile = value => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password && !url.port
        && ["otobanana.com", "www.otobanana.com"].includes(url.hostname)
        && url.pathname !== "/" ? url.href : null;
    } catch { return null; }
  };
  const safeAsset = value => {
    if (typeof value !== "string" || !value) return null;
    if (value.startsWith("assets/") && !/[\\?#:\u0000-\u001f]/.test(value)
      && value.split("/").every(part => part && part !== "." && part !== "..")) return value;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  };
  const safeEventUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password && !url.port
        && (url.hostname === "otobanana.com" || url.hostname.endsWith(".otobanana.com")) ? url.href : null;
    } catch { return null; }
  };
  const pad = value => ("0" + value).slice(-2);
  function describeDate(iso) {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) return null;
    const japan = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    const year = japan.getUTCFullYear(), month = japan.getUTCMonth() + 1, day = japan.getUTCDate();
    const weekday = ["日", "月", "火", "水", "木", "金", "土"][japan.getUTCDay()];
    return {
      iso, timestamp: date.getTime(),
      key: `${year}-${pad(month)}-${pad(day)}`,
      short: `${month}/${day}（${weekday}）`,
      compact: `${month}/${day}(${weekday})`,
      time: `${pad(japan.getUTCHours())}:${pad(japan.getUTCMinutes())}〜`
    };
  }
  function shuffled(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }
  const normalized = value => String(value || "").normalize("NFKC").replace(/\s+/g, "").toLocaleLowerCase("ja-JP");
  const participants = source.map((item, index) => ({
    ...item,
    id: String(item.id || `participant-${index + 1}`),
    name: String(item.name || "参加配信者"),
    gender: String(item.gender || "未回答"),
    genres: [...new Set((Array.isArray(item.genres) ? item.genres : []).filter(Boolean).map(value => String(value).trim()).filter(Boolean))],
    dates: [...new Set(Array.isArray(item.schedules) ? item.schedules : [])].map(describeDate).filter(Boolean).sort((a, b) => a.timestamp - b.timestamp)
  }));
  const ordered = config.shuffleOnVisit !== false ? shuffled(participants) : participants;
  const state = { gender: "all", genre: "all", date: "all", query: "" };
  const nodes = [];
  const template = byId("card-template");
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);
    byId("toast").textContent = message;
    byId("toast").hidden = false;
    toastTimer = setTimeout(() => { byId("toast").hidden = true; }, 4500);
  }
  function avatarFor(participant, index) {
    const asset = safeAsset(participant.avatar);
    const initials = [...participant.name].slice(0, 2).join("");
    const fallback = () => {
      const el = make("span", "avatar-placeholder", initials);
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", `${participant.name}のアイコン未設定`);
      return el;
    };
    if (asset) {
      const img = make("img", "avatar-image");
      img.src = asset; img.alt = `${participant.name}のアイコン`;
      img.width = 168; img.height = 168;
      img.loading = index < 3 ? "eager" : "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => img.replaceWith(fallback()), { once: true });
      return img;
    }
    if (isDemo && ["sun", "moon", "bloom"].includes(participant.sampleAvatar)) {
      const wrapper = make("span", `avatar-sample avatar-sample--${participant.sampleAvatar}`);
      wrapper.setAttribute("role", "img");
      wrapper.setAttribute("aria-label", "掲載イメージ用のサンプルアイコン");
      return wrapper;
    }
    return fallback();
  }
  function buildCard(participant, index) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.participantId = participant.id;
    card.querySelector(".avatar-container").append(avatarFor(participant, index));
    card.querySelector(".participant-name").textContent = participant.name;
    const tags = card.querySelector(".participant-tags");
    const genderClass = participant.gender === "女性" ? "female" : participant.gender === "男性" ? "male" : "neutral";
    const genderTag = make("span", `participant-tag participant-tag--gender participant-tag--${genderClass}`);
    if (genderClass !== "neutral") {
      const symbol = icon(genderClass);
      symbol.setAttribute("class", "gender-symbol"); genderTag.append(symbol);
    }
    genderTag.append(make("span", "", participant.gender)); tags.append(genderTag);
    participant.genres.forEach(genre => tags.append(make("span", "participant-tag", `#${genre}`)));
    const list = card.querySelector(".schedule-list");
    list.id = `schedule-${index}`;
    const rows = participant.dates.map((date, scheduleIndex) => {
      const row = make("li");
      const time = make("time"); time.dateTime = date.iso;
      time.append(make("span", "schedule-date", date.compact), make("span", "schedule-time", date.time));
      row.append(time); row.hidden = scheduleIndex >= 3;
      list.append(row);
      return { row, date, scheduleIndex };
    });
    if (!rows.length) list.append(make("li", "", "配信予定は準備中です"));
    let expanded = false;
    let selectedDate = "all";
    let more;
    let moreLabel;
    function updateScheduleVisibility() {
      let hiddenCount = 0;
      rows.forEach(({ row, date, scheduleIndex }) => {
        row.hidden = !expanded && scheduleIndex >= 3 && date.key !== selectedDate;
        if (row.hidden) hiddenCount++;
      });
      if (more) {
        const collapsibleCount = rows.filter(({ date, scheduleIndex }) => scheduleIndex >= 3 && date.key !== selectedDate).length;
        more.hidden = collapsibleCount === 0;
        more.setAttribute("aria-expanded", String(expanded));
        moreLabel.textContent = expanded ? "閉じる" : `もっと見る（残り${hiddenCount}件）`;
      }
    }
    if (rows.length > 3) {
      more = make("button", "more-button"); more.type = "button";
      more.setAttribute("aria-expanded", "false"); more.setAttribute("aria-controls", list.id);
      moreLabel = make("span", "", `もっと見る（残り${rows.length - 3}件）`);
      more.append(moreLabel, icon("down"));
      more.addEventListener("click", () => {
        expanded = !expanded;
        updateScheduleVisibility();
      });
      card.querySelector(".schedule-expand").append(more);
    }
    const comment = card.querySelector(".participant-comment");
    comment.textContent = String(participant.comment || "");
    comment.hidden = !participant.comment;
    const profileUrl = safeProfile(participant.profileUrl);
    const link = make(profileUrl ? "a" : "button", "profile-button");
    link.append(make("span", "", "プロフィールを見る"), icon("right"));
    if (profileUrl) {
      link.href = profileUrl; link.target = "_blank"; link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `${participant.name}のプロフィールを見る（新しいタブ）`);
    } else {
      link.type = "button";
      link.addEventListener("click", () => notify(isDemo ? "サンプル画面のため、プロフィールへのリンクは未設定です。" : "この配信者のプロフィールは準備中です。"));
    }
    card.querySelector(".profile-action").append(link);
    return {
      participant, card,
      highlightDate(key) {
        selectedDate = key;
        rows.forEach(({ row, date }) => row.classList.toggle("is-matching", key === date.key));
        updateScheduleVisibility();
      }
    };
  }
  const fragment = document.createDocumentFragment();
  ordered.forEach((participant, index) => {
    const node = buildCard(participant, index); nodes.push(node); fragment.append(node.card);
  });
  byId("participants").textContent = "";
  byId("participants").append(fragment);
  const dates = new Map();
  participants.forEach(participant => participant.dates.forEach(date => dates.set(date.key, date.short)));
  const genders = ["女性", "男性", "その他", "未回答"].filter(gender => participants.some(participant => participant.gender === gender));
  const defaultGenres = ["雑談", "猥談", "オナニー", "ASMR・シチュボ", "オナサポ", "S・M", "リアセ", "その他"];
  const configuredGenres = Array.isArray(config.genreOrder) ? config.genreOrder : defaultGenres;
  const namedGenres = [...new Set(configuredGenres.filter(value => typeof value === "string").map(value => value.trim()).filter(value => value && value !== "その他"))];
  // Keep free-text tags on cards; collect them under one filter until reviewed.
  const genreCategory = value => namedGenres.includes(value) ? value : "その他";
  const presentGenres = new Set(participants.reduce((all, participant) => all.concat(participant.genres.map(genreCategory)), []));
  const genres = [...namedGenres, "その他"].filter(genre => presentGenres.has(genre));
  function setupFilters(containerId, key, values) {
    const container = byId(containerId);
    container.textContent = "";
    for (const [value, label] of [["all", "すべて"], ...values]) {
      const button = make("button", "filter-chip", label); button.type = "button";
      button.setAttribute("data-requires-script", "");
      button.dataset.filterValue = value; button.setAttribute("aria-pressed", String(value === "all"));
      button.addEventListener("click", () => { state[key] = value; update(); });
      container.append(button);
    }
  }
  setupFilters("gender-filters", "gender", genders.map(gender => [gender, gender]));
  setupFilters("genre-filters", "genre", genres.map(genre => [genre, `#${genre}`]));
  setupFilters("date-filters", "date", [...dates].sort(([a], [b]) => a.localeCompare(b)));
  const smallScreen = window.matchMedia("(max-width: 600px)");
  const adaptFilters = () => { byId("filter-details").open = !smallScreen.matches; };
  adaptFilters();
  if (smallScreen.addEventListener) smallScreen.addEventListener("change", adaptFilters);
  else if (smallScreen.addListener) smallScreen.addListener(adaptFilters);
  function setColumns(value) {
    const columns = String(value) === "1" ? "1" : "2";
    document.body.setAttribute("data-mobile-columns", columns);
    document.querySelectorAll(".view-button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.columns === columns)));
  }
  document.querySelectorAll(".view-button").forEach(button => button.addEventListener("click", () => setColumns(button.dataset.columns)));
  setColumns(config.mobileColumns || 2);
  function update() {
    let count = 0;
    for (const node of nodes) {
      const participant = node.participant;
      const visible = (state.gender === "all" || participant.gender === state.gender)
        && (state.genre === "all" || participant.genres.some(genre => genreCategory(genre) === state.genre))
        && (state.date === "all" || participant.dates.some(date => date.key === state.date))
        && [participant.name, ...participant.genres.map(genre => `#${genre}`)].some(value => normalized(value).includes(normalized(state.query)));
      node.card.hidden = !visible;
      node.highlightDate(state.date);
      if (visible) count++;
    }
    for (const [containerId, key] of [["gender-filters", "gender"], ["genre-filters", "genre"], ["date-filters", "date"]]) {
      byId(containerId).querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filterValue === state[key])));
    }
    byId("result-count").textContent = "";
    byId("result-count").append(make("strong", "", count), document.createTextNode(`人 / 全${participants.length}人`));
    byId("empty-state").hidden = count !== 0;
    byId("participants").hidden = count === 0;
    byId("reset-filters").hidden = state.gender === "all" && state.genre === "all" && state.date === "all" && !state.query;
    const activeCount = [state.gender, state.genre, state.date].filter(value => value !== "all").length;
    byId("active-filter-count").hidden = activeCount === 0;
    byId("active-filter-count").textContent = `${activeCount}条件`;
  }
  function resetFilters() {
    Object.assign(state, { gender: "all", genre: "all", date: "all", query: "" });
    byId("name-search").value = ""; update();
  }
  byId("name-search").addEventListener("input", event => { state.query = event.target.value; update(); });
  byId("reset-filters").addEventListener("click", resetFilters);
  byId("empty-reset").addEventListener("click", () => { resetFilters(); byId("name-search").focus(); });
  const eventUrl = safeEventUrl(config.eventArticleUrl);
  const officialUrl = safeEventUrl(config.officialUrl) || "https://otobanana.com/";
  byId("event-link").href = eventUrl || officialUrl;
  byId("event-link").querySelector("span").textContent = eventUrl ? "イベント詳細に戻る" : "OTOBANANAへ";
  byId("footer-event-link").href = eventUrl || officialUrl;
  byId("footer-event-link").textContent = eventUrl ? "イベント詳細を見る ↗" : "OTOBANANAへ ↗";
  byId("demo-label").hidden = !isDemo;
  byId("sample-note").hidden = !isDemo;
  byId("shuffle-note").hidden = config.shuffleOnVisit === false;
  update();
  document.querySelectorAll("[data-requires-script]").forEach(control => { control.disabled = false; });
  byId("interaction-notice").hidden = true;
  document.body.classList.add("is-ready");
  } catch (error) {
    console.error("Participant page could not enable interactions:", error);
    document.querySelectorAll("[data-requires-script]").forEach(control => { control.disabled = true; });
    const notice = document.getElementById("interaction-notice");
    if (notice) notice.hidden = false;
  }
})();
