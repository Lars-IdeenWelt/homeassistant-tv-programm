/*
 * TV-Programm-Karte für Home Assistant
 * Wird von der Integration "tv_programm" automatisch geladen.
 *
 * type: custom:tv-programm-card
 * title: TV-Programm          (optional)
 * entities: [sensor.das_erste, ...]   (optional, sonst alle Sender der Integration)
 * view: now | primetime | timeline   (Start-Ansicht, Standard: now)
 * primetime: "20:15"          (optional)
 * hours: 3                    (Zeitleiste: sichtbare Stunden)
 * show_tabs: true
 * show_description: true      (Kurzbeschreibung in der Jetzt-Ansicht)
 */

const CARD_VERSION = "1.3.2";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const VIEWS = [
  { id: "now", label: "Jetzt", icon: "mdi:play-circle-outline" },
  { id: "primetime", label: "20:15", icon: "mdi:weather-night" },
  { id: "timeline", label: "Zeitleiste", icon: "mdi:timeline-clock-outline" },
];

const STYLE = `
:host { --tvp-accent: var(--primary-color, #03a9f4); --tvp-radius: 12px; }
ha-card { overflow: hidden; }
.header { display:flex; align-items:center; gap:12px; padding:16px 16px 8px; flex-wrap:wrap; }
.header h1 { font-size: 1.25rem; font-weight: 500; margin:0; flex:1 1 auto; color: var(--primary-text-color); display:flex; align-items:center; gap:8px; }
.header h1 .clock { font-size: .9rem; font-weight: 400; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
.tabs { display:flex; gap:4px; background: var(--secondary-background-color, rgba(127,127,127,.12)); padding:3px; border-radius: 999px; }
.tab { all: unset; cursor:pointer; padding:6px 12px; border-radius:999px; font-size:.85rem; color: var(--secondary-text-color); display:flex; align-items:center; gap:6px; transition: background .2s, color .2s; }
.tab ha-icon { --mdc-icon-size: 18px; }
.tab:hover { color: var(--primary-text-color); }
.tab.active { background: var(--card-background-color, #fff); color: var(--tvp-accent); box-shadow: 0 1px 3px rgba(0,0,0,.15); font-weight:500; }
.tab:focus-visible { outline: 2px solid var(--tvp-accent); }
.content { padding: 4px 8px 12px; }
.empty { padding: 24px 16px; text-align:center; color: var(--secondary-text-color); }

/* Logos */
.logo { width:48px; height:48px; flex:0 0 48px; border-radius:10px; background: var(--secondary-background-color, rgba(127,127,127,.12)); display:flex; align-items:center; justify-content:center; overflow:hidden; }
.logo img { max-width: 80%; max-height: 80%; object-fit: contain; }
.logo .initials { font-weight:700; font-size:.8rem; color: var(--secondary-text-color); text-align:center; line-height:1.05; padding:2px; white-space:nowrap; }
.logo.sm .initials { font-size:.7rem; }
.logo.sm { width:36px; height:36px; flex-basis:36px; border-radius:8px; }

/* Jetzt */
.row { display:flex; gap:12px; padding:10px 8px; border-radius: var(--tvp-radius); cursor:pointer; align-items:flex-start; transition: background .15s; }
.row:hover { background: var(--secondary-background-color, rgba(127,127,127,.08)); }
.row + .row { border-top: 1px solid var(--divider-color, rgba(127,127,127,.2)); }
.row:hover + .row { border-top-color: transparent; }
.info { flex:1 1 auto; min-width:0; }
.channel { font-size:.75rem; color: var(--secondary-text-color); text-transform: uppercase; letter-spacing: .04em; display:flex; justify-content:space-between; gap:8px; }
.channel .remaining { text-transform:none; letter-spacing:0; font-variant-numeric: tabular-nums; }
.title { font-size: 1rem; font-weight: 500; color: var(--primary-text-color); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px; }
.subtitle { font-size:.85rem; color: var(--secondary-text-color); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.desc { font-size:.82rem; color: var(--secondary-text-color); margin-top:4px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.progress { height:4px; border-radius:2px; background: var(--divider-color, rgba(127,127,127,.25)); margin:6px 0 4px; overflow:hidden; }
.progress > div { height:100%; background: var(--tvp-accent); border-radius:2px; }
.times { display:flex; justify-content:space-between; font-size:.75rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
.next { font-size:.82rem; color: var(--secondary-text-color); margin-top:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.next b { color: var(--primary-text-color); font-weight:500; }
.next .t { font-variant-numeric: tabular-nums; margin-right:4px; }
.chip { display:inline-block; font-size:.7rem; padding:1px 7px; border-radius:999px; background: color-mix(in srgb, var(--tvp-accent) 15%, transparent); color: var(--tvp-accent); margin-left:6px; vertical-align: middle; font-weight:500; }
.offair { color: var(--secondary-text-color); font-style: italic; }

/* 20:15 */
.grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap:10px; padding:4px 8px; }
.tile { border-radius: var(--tvp-radius); overflow:hidden; background: var(--secondary-background-color, rgba(127,127,127,.08)); cursor:pointer; display:flex; flex-direction:column; transition: transform .15s, box-shadow .15s; }
.tile:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,.15); }
.tile .img { aspect-ratio: 16/9; background: linear-gradient(135deg, color-mix(in srgb, var(--tvp-accent) 35%, transparent), color-mix(in srgb, var(--tvp-accent) 8%, transparent)); background-size: cover; background-position:center; position:relative; }
.tile .img .ph { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:1.6rem; font-weight:700; color: var(--tvp-accent); opacity:.55; text-align:center; padding:0 12px; }
.tile .img .badge { position:absolute; left:8px; top:8px; background: rgba(0,0,0,.6); color:#fff; font-size:.75rem; padding:2px 8px; border-radius:6px; backdrop-filter: blur(4px); }
.tile .img .time { position:absolute; right:8px; bottom:8px; background: rgba(0,0,0,.6); color:#fff; font-size:.8rem; padding:2px 8px; border-radius:6px; font-variant-numeric: tabular-nums; }
.tile .body { padding:10px 12px 12px; }
.tile .title { white-space: normal; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
.ptinfo { padding: 0 16px 8px; font-size:.85rem; color: var(--secondary-text-color); }

/* Zeitleiste */
.tl-wrap { overflow-x:auto; overflow-y:hidden; overscroll-behavior-x: contain; touch-action: pan-x pan-y; margin: 0 8px; border-radius: var(--tvp-radius); border:1px solid var(--divider-color, rgba(127,127,127,.2)); scrollbar-width: thin; }
.tl { position:relative; }
.tl-row { display:flex; height:56px; border-bottom:1px solid var(--divider-color, rgba(127,127,127,.2)); }
.tl-row:last-child { border-bottom:none; }
.tl-head { height:28px; }
.tl-label { position:sticky; left:0; z-index:3; width:72px; flex:0 0 72px; background: var(--card-background-color, #fff); display:flex; align-items:center; justify-content:center; border-right:1px solid var(--divider-color, rgba(127,127,127,.2)); }
.tl-track { position:relative; flex:0 0 auto; }
.tl-tick { position:absolute; top:0; bottom:0; font-size:.72rem; color: var(--secondary-text-color); padding:6px 0 0 6px; border-left:1px solid var(--divider-color, rgba(127,127,127,.2)); font-variant-numeric: tabular-nums; }
.tl-block { position:absolute; top:4px; bottom:4px; border-radius:8px; padding:5px 8px; box-sizing:border-box; overflow:hidden; cursor:pointer;
  background: var(--secondary-background-color, rgba(127,127,127,.1)); border:1px solid var(--divider-color, rgba(127,127,127,.2)); transition: background .15s; }
.tl-block:hover { background: color-mix(in srgb, var(--tvp-accent) 18%, var(--card-background-color, #fff)); }
.tl-block.live { background: color-mix(in srgb, var(--tvp-accent) 14%, var(--card-background-color, #fff)); border-color: color-mix(in srgb, var(--tvp-accent) 50%, transparent); }
.tl-block .bt { font-size:.82rem; font-weight:500; color: var(--primary-text-color); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.tl-block .bs { font-size:.72rem; color: var(--secondary-text-color); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-variant-numeric: tabular-nums; }
.tl-now { position:absolute; top:0; bottom:0; width:2px; background: var(--error-color, #db4437); z-index:2; pointer-events:none; }
.tl-now::before { content:""; position:absolute; top:0; left:-4px; width:10px; height:10px; border-radius:50%; background: var(--error-color, #db4437); }
.tl-nav { display:flex; justify-content:flex-end; gap:4px; padding: 0 8px 8px; }
.iconbtn { all:unset; cursor:pointer; border-radius:999px; padding:4px 10px; font-size:.8rem; color: var(--secondary-text-color); display:flex; align-items:center; gap:4px; }
.iconbtn:hover { background: var(--secondary-background-color, rgba(127,127,127,.12)); color: var(--primary-text-color); }
.iconbtn ha-icon { --mdc-icon-size: 18px; }

/* Details */
/* Natives <dialog> im Top-Layer: unabhängig von Theme, transform, backdrop-filter oder overflow der Karte */
dialog.dlg { border:none; padding:0; margin:auto; background:transparent; width: min(560px, calc(100vw - 32px)); max-width:none; max-height: 85vh; overflow:visible; color: var(--primary-text-color); }
dialog.dlg::backdrop { background: rgba(0,0,0,.5); backdrop-filter: blur(3px); }
dialog.dlg[open] { animation: fade .15s; }
.sheet { background: linear-gradient(var(--card-background-color, #fff), var(--card-background-color, #fff)), var(--primary-background-color, #fafafa); outline:none; width:100%; max-height: 85vh; overflow:auto; overscroll-behavior: contain; border-radius: var(--tvp-radius); box-shadow: 0 10px 40px rgba(0,0,0,.35); animation: up .2s ease-out; position:relative; }
.sheet .topbar { position:sticky; top:0; height:0; z-index:2; }
.sheet .topbar .close { all:unset; cursor:pointer; position:absolute; right:10px; top:10px; width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center;
  background: linear-gradient(var(--card-background-color, #fff), var(--card-background-color, #fff)), var(--primary-background-color, #fafafa); color: var(--primary-text-color); box-shadow: 0 2px 8px rgba(0,0,0,.25); }
.sheet .topbar .close:focus-visible { outline: 2px solid var(--tvp-accent); }
.sheet .topbar .close svg { width:22px; height:22px; fill: currentColor; }
@media (max-width: 600px) {
  dialog.dlg { width:100vw; margin: auto 0 0 0; max-height: 90vh; }
  .sheet { max-height: 90vh; border-radius: var(--tvp-radius) var(--tvp-radius) 0 0; }
}
.sheet .hero { display:block; width:100%; height:auto; max-height:45vh; object-fit:cover; object-position:center top; background: var(--secondary-background-color, rgba(127,127,127,.12)); }
.sheet .inner { padding:16px 16px 20px; }
.sheet .inner > .meta:first-child { padding-right: 48px; min-height: 40px; }
.sheet h2 { margin: 4px 0 2px; font-size:1.2rem; font-weight:500; color: var(--primary-text-color); }
.sheet .meta { font-size:.85rem; color: var(--secondary-text-color); display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
.sheet p { font-size:.9rem; line-height:1.45; color: var(--primary-text-color); margin: 12px 0 0; white-space: pre-line; }
.sheet .later { margin-top:16px; border-top:1px solid var(--divider-color, rgba(127,127,127,.2)); padding-top:8px; }
.sheet .later div { display:flex; gap:10px; padding:4px 0; font-size:.85rem; cursor:pointer; }
.sheet .later div:hover b { color: var(--tvp-accent); }
.sheet .later .t { color: var(--secondary-text-color); font-variant-numeric: tabular-nums; width:42px; flex:0 0 42px; }
.sheet .later b { font-weight:400; color: var(--primary-text-color); }
@keyframes fade { from { opacity:0 } }
@keyframes up { from { transform: translateY(30px); opacity:.5 } }
`;

class TvProgrammCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._view = null;
    this._detail = null; // {entity, idx}
    this._tlOffset = 0; // Stunden
    this._sig = "";
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
  }

  static getStubConfig() {
    return { title: "TV-Programm", view: "now" };
  }

  static getConfigElement() {
    return document.createElement("tv-programm-card-editor");
  }

  setConfig(config) {
    this._config = {
      title: "TV-Programm",
      view: "now",
      hours: 3,
      primetime: "20:15",
      show_tabs: true,
      show_description: true,
      ...config,
    };
    if (!["now", "primetime", "timeline"].includes(this._config.view)) {
      throw new Error("view muss now, primetime oder timeline sein");
    }
    // Start-Ansicht übernehmen, wenn sie neu ist oder im Editor geändert wurde
    if (!this._view || this._config.view !== this._configuredView) this._view = this._config.view;
    this._configuredView = this._config.view;
    this._sig = "";
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const channels = this._channels();
    const minute = Math.floor(Date.now() / 60000);
    const sig = minute + "|" + channels.map((c) => c.entity_id + c.last_updated).join(",");
    if (sig !== this._sig) {
      this._sig = sig;
      this._render();
    }
  }

  getCardSize() {
    return Math.max(3, this._channels().length + 1);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  /* ---------- Daten ---------- */

  _channels() {
    if (!this._hass) return [];
    const states = this._hass.states;
    let list;
    if (Array.isArray(this._config.entities) && this._config.entities.length) {
      list = this._config.entities
        .map((e) => (typeof e === "string" ? e : e.entity))
        .map((id) => states[id])
        .filter(Boolean);
    } else {
      list = Object.values(states)
        .filter((s) => s.entity_id.startsWith("sensor.") && s.attributes.tv_programm)
        .sort((a, b) => (a.attributes.order ?? 0) - (b.attributes.order ?? 0));
    }
    return list;
  }

  _prog(stateObj) {
    const items = stateObj.attributes.programme || [];
    return items.map((p) => ({ ...p, _s: new Date(p.start), _e: new Date(p.end) }));
  }

  _lang() {
    return this._hass?.locale?.language || this._hass?.language || "de";
  }

  _t(d) {
    return d.toLocaleTimeString(this._lang(), { hour: "2-digit", minute: "2-digit" });
  }

  _day(d) {
    const today = new Date();
    const tomorrow = new Date(Date.now() + 86400000);
    if (d.toDateString() === today.toDateString()) return "heute";
    if (d.toDateString() === tomorrow.toDateString()) return "morgen";
    return d.toLocaleDateString(this._lang(), { weekday: "short", day: "2-digit", month: "2-digit" });
  }

  _logo(s, small = false) {
    const a = s.attributes;
    const name = a.channel || a.friendly_name || s.entity_id;
    const logo = a.logo || a.entity_picture;
    const initials = esc(this._abbr(name));
    return `<div class="logo ${small ? "sm" : ""}" title="${esc(name)}">${
      logo
        ? `<img src="${esc(logo)}" alt="${esc(name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'initials',textContent:this.alt}))">`
        : `<span class="initials">${initials}</span>`
    }</div>`;
  }

  _abbr(name) {
    const clean = String(name).replace(/\s*(HD|SD|\.de)$/i, "").trim();
    if (clean.length <= 5) return clean;
    const words = clean.split(/[\s\-_]+/).filter(Boolean);
    if (words.length > 1) return words.slice(0, 3).map((w) => (/^\d/.test(w) ? w : w[0].toUpperCase())).join("");
    return clean.slice(0, 4);
  }

  _primetimeTarget() {
    const [h, m] = String(this._config.primetime).split(":").map(Number);
    const now = new Date();
    const t = new Date(now);
    t.setHours(h || 20, m || 0, 0, 0);
    // Nach Mitternacht vor 4 Uhr: noch "heute Abend" = gestern -> morgen anzeigen ist sinnvoller
    if (now - t > 3 * 3600000) t.setDate(t.getDate() + 1);
    return t;
  }

  /* ---------- Rendering ---------- */

  _render() {
    if (!this._config || !this._hass) return;
    const channels = this._channels();
    const now = new Date();
    let body;
    if (!channels.length) {
      body = `<div class="empty">Keine Sender gefunden.<br>Richte die Integration <b>TV-Programm</b> ein und wähle Sender aus.</div>`;
    } else if (this._view === "primetime") {
      body = this._renderPrimetime(channels);
    } else if (this._view === "timeline") {
      body = this._renderTimeline(channels, now);
    } else {
      body = this._renderNow(channels, now);
    }

    const tabs = this._config.show_tabs
      ? `<div class="tabs" role="tablist">${VIEWS.map(
          (v) =>
            `<button class="tab ${v.id === this._view ? "active" : ""}" role="tab" aria-selected="${v.id === this._view}" data-action="view" data-view="${v.id}"><ha-icon icon="${v.icon}"></ha-icon>${
              v.id === "primetime" ? esc(this._config.primetime) : v.label
            }</button>`
        ).join("")}</div>`
      : "";

    this._ensureSkeleton();
    const scroll = this._card.querySelector(".tl-wrap")?.scrollLeft;
    this._card.innerHTML = `
        <div class="header">
          ${this._config.title ? `<h1>${esc(this._config.title)} <span class="clock">${this._t(now)}</span></h1>` : `<h1></h1>`}
          ${tabs}
        </div>
        <div class="content">${body}</div>`;
    const wrap = this._card.querySelector(".tl-wrap");
    if (wrap && scroll != null) wrap.scrollLeft = scroll;
    this._renderDialog(now);
  }

  _ensureSkeleton() {
    if (this._card) return;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card></ha-card><dialog class="dlg" aria-label="Sendungsdetails"></dialog>`;
    this._card = this.shadowRoot.querySelector("ha-card");
    this._dlg = this.shadowRoot.querySelector("dialog");
    // Wischgesten in der Zeitleiste (und im Detailfenster) nicht an das Dashboard weitergeben.
    // Sonst wechselt die Wisch-Navigation zwischen Dashboard-Ansichten (z. B. auf Tablets).
    const SWIPE_EVENTS = ["touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "pointermove", "pointerup", "pointercancel", "mousedown", "mousemove", "mouseup"];
    const isolate = (el, onlyTimeline) => {
      for (const type of SWIPE_EVENTS) {
        el.addEventListener(
          type,
          (e) => {
            if (!onlyTimeline || e.composedPath().some((n) => n.classList?.contains("tl-wrap"))) e.stopPropagation();
          },
          { passive: true }
        );
      }
    };
    isolate(this._card, true);
    isolate(this._dlg, false);
    // Tippen auf den abgedunkelten Hintergrund schließt
    this._dlg.addEventListener("click", (e) => {
      if (e.target === this._dlg) this._closeDetail();
    });
    // Escape-Taste
    this._dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      this._closeDetail();
    });
  }

  _renderDialog(now) {
    const dlg = this._dlg;
    const html = this._detail ? this._renderDetail(now) : "";
    if (!html) {
      if (this._detail) this._detail = null;
      if (dlg.open) this._closeDetail();
      return;
    }
    const key = `${this._detail.entity}|${this._detail.idx}`;
    const sheet = dlg.querySelector(".sheet");
    const top = key === this._dlgKey && sheet ? sheet.scrollTop : 0;
    dlg.innerHTML = html;
    this._dlgKey = key;
    const newSheet = dlg.querySelector(".sheet");
    if (newSheet) newSheet.scrollTop = top;
    if (!dlg.open) {
      try {
        dlg.showModal();
      } catch (_e) {
        dlg.setAttribute("open", "");
      }
      // Zurück-Taste (Android/Browser) schließt den Dialog statt die Seite zu verlassen
      try {
        history.pushState({ ...(history.state || {}), tvProgrammDetail: true }, "");
        this._pushed = true;
      } catch (_e) {
        this._pushed = false;
      }
    }
  }

  _closeDetail(fromHistory = false) {
    this._detail = null;
    this._dlgKey = null;
    if (this._dlg?.open) this._dlg.close();
    if (this._dlg) this._dlg.innerHTML = "";
    if (this._pushed) {
      this._pushed = false;
      if (!fromHistory && history.state?.tvProgrammDetail) history.back();
    }
  }

  connectedCallback() {
    this._onPop = () => {
      if (this._pushed || this._dlg?.open) {
        this._pushed = false;
        this._closeDetail(true);
      }
    };
    window.addEventListener("popstate", this._onPop);
  }

  disconnectedCallback() {
    window.removeEventListener("popstate", this._onPop);
    if (this._dlg?.open) this._closeDetail();
  }

  _renderNow(channels, now) {
    return channels
      .map((s) => {
        const a = s.attributes;
        const prog = this._prog(s);
        const curIdx = prog.findIndex((p) => p._s <= now && now < p._e);
        const cur = prog[curIdx];
        const nxt = curIdx >= 0 ? prog[curIdx + 1] : prog.find((p) => p._s > now);
        const name = esc(a.channel || a.friendly_name);
        if (!cur) {
          return `<div class="row" data-action="detail" data-entity="${s.entity_id}" data-idx="${nxt ? prog.indexOf(nxt) : -1}">
            ${this._logo(s)}
            <div class="info"><div class="channel"><span>${name}</span></div>
              <div class="title offair">Kein Programm verfügbar</div>
              ${nxt ? `<div class="next"><span class="t">${this._t(nxt._s)}</span><b>${esc(nxt.title)}</b></div>` : ""}
            </div></div>`;
        }
        const pct = Math.max(0, Math.min(100, ((now - cur._s) / (cur._e - cur._s)) * 100));
        const left = Math.max(0, Math.round((cur._e - now) / 60000));
        return `<div class="row" data-action="detail" data-entity="${s.entity_id}" data-idx="${curIdx}">
          ${this._logo(s)}
          <div class="info">
            <div class="channel"><span>${name}</span><span class="remaining">noch ${left} Min.</span></div>
            <div class="title">${esc(cur.title)}${cur.episode ? `<span class="chip">${esc(cur.episode)}</span>` : ""}</div>
            ${cur.subtitle ? `<div class="subtitle">${esc(cur.subtitle)}</div>` : ""}
            <div class="progress"><div style="width:${pct.toFixed(1)}%"></div></div>
            <div class="times"><span>${this._t(cur._s)}</span><span>${this._t(cur._e)}</span></div>
            ${this._config.show_description && cur.description ? `<div class="desc">${esc(cur.description)}</div>` : ""}
            ${nxt ? `<div class="next">Danach <span class="t">${this._t(nxt._s)}</span><b>${esc(nxt.title)}</b></div>` : ""}
          </div>
        </div>`;
      })
      .join("");
  }

  _renderPrimetime(channels) {
    const target = this._primetimeTarget();
    const tiles = channels
      .map((s) => {
        const prog = this._prog(s);
        // Bevorzugt die Sendung, die rund um die Primetime beginnt, sonst die dann laufende
        let idx = -1;
        let best = Infinity;
        prog.forEach((p, i) => {
          const diff = (p._s - target) / 60000;
          if (diff >= -10 && diff <= 20 && Math.abs(diff) < best) {
            best = Math.abs(diff);
            idx = i;
          }
        });
        if (idx < 0) idx = prog.findIndex((p) => p._s <= target && target < p._e);
        if (idx < 0) return "";
        const p = prog[idx];
        const a = s.attributes;
        const img = p.image ? `style="background-image:url('${esc(p.image)}')"` : "";
        return `<div class="tile" data-action="detail" data-entity="${s.entity_id}" data-idx="${idx}">
          <div class="img" ${img}>${p.image ? "" : `<span class="ph">${esc(a.channel || a.friendly_name)}</span>`}
            ${p.image ? `<span class="badge">${esc(a.channel || a.friendly_name)}</span>` : ""}
            <span class="time">${this._t(p._s)} – ${this._t(p._e)}</span>
          </div>
          <div class="body">
            <div class="title">${esc(p.title)}</div>
            ${p.category || p.episode ? `<div class="subtitle">${esc([p.category, p.episode].filter(Boolean).join(" · "))}</div>` : ""}
            ${p.description ? `<div class="desc">${esc(p.description)}</div>` : ""}
          </div>
        </div>`;
      })
      .join("");
    return `<div class="ptinfo">${esc(this._day(target))} um ${this._t(target)} Uhr</div>${
      tiles.trim() ? `<div class="grid">${tiles}</div>` : `<div class="empty">Für diesen Zeitpunkt sind noch keine Daten vorhanden.</div>`
    }`;
  }

  _renderTimeline(channels, now) {
    const hours = Math.max(1, Number(this._config.hours) || 3);
    const pxPerMin = 4; // 240px pro Stunde
    const start = new Date(now);
    start.setMinutes(now.getMinutes() < 30 ? 0 : 30, 0, 0);
    start.setTime(start.getTime() + this._tlOffset * 3600000);
    const end = new Date(start.getTime() + hours * 3600000);
    const width = hours * 60 * pxPerMin;
    const x = (d) => ((d - start) / 60000) * pxPerMin;

    let ticks = "";
    for (let t = new Date(start); t < end; t = new Date(t.getTime() + 30 * 60000)) {
      ticks += `<div class="tl-tick" style="left:${x(t)}px">${this._t(t)}</div>`;
    }

    const rows = channels
      .map((s) => {
        const prog = this._prog(s);
        const blocks = prog
          .map((p, idx) => ({ p, idx }))
          .filter(({ p }) => p._e > start && p._s < end)
          .map(({ p, idx }) => {
            const l = Math.max(0, x(p._s));
            const r = Math.min(width, x(p._e));
            const live = p._s <= now && now < p._e;
            return `<div class="tl-block ${live ? "live" : ""}" style="left:${l + 1}px;width:${Math.max(4, r - l - 2)}px"
              data-action="detail" data-entity="${s.entity_id}" data-idx="${idx}" title="${esc(p.title)}">
              <div class="bt">${esc(p.title)}</div>
              <div class="bs">${this._t(p._s)} – ${this._t(p._e)}</div>
            </div>`;
          })
          .join("");
        return `<div class="tl-row"><div class="tl-label">${this._logo(s, true)}</div><div class="tl-track" style="width:${width}px">${blocks}</div></div>`;
      })
      .join("");

    const nowLine = now >= start && now < end ? `<div class="tl-now" style="left:${72 + x(now)}px"></div>` : "";
    return `<div class="tl-nav">
        <button class="iconbtn" data-action="tl" data-dir="-1"><ha-icon icon="mdi:chevron-left"></ha-icon>früher</button>
        <button class="iconbtn" data-action="tl" data-dir="0"><ha-icon icon="mdi:clock-outline"></ha-icon>jetzt</button>
        <button class="iconbtn" data-action="tl" data-dir="1">später<ha-icon icon="mdi:chevron-right"></ha-icon></button>
      </div>
      <div class="tl-wrap"><div class="tl" style="width:${width + 72}px">
        <div class="tl-row tl-head"><div class="tl-label" style="font-size:.72rem;color:var(--secondary-text-color)">${esc(this._day(start))}</div><div class="tl-track" style="width:${width}px">${ticks}</div></div>
        ${rows}
        ${nowLine}
      </div></div>`;
  }

  _renderDetail(now) {
    const s = this._hass.states[this._detail.entity];
    if (!s) return "";
    const prog = this._prog(s);
    const p = prog[this._detail.idx];
    if (!p) return "";
    const a = s.attributes;
    const live = p._s <= now && now < p._e;
    const dur = Math.round((p._e - p._s) / 60000);
    const later = prog.slice(this._detail.idx + 1, this._detail.idx + 7);
    return `<div class="sheet" tabindex="-1" autofocus>
        <div class="topbar"><button class="close" data-action="close" aria-label="Schließen" title="Schließen"><svg viewBox="0 0 24 24"><path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg></button></div>
        ${p.image ? `<img class="hero" src="${esc(p.image)}" alt="" onerror="this.remove()">` : ""}
        <div class="inner">
          <div class="meta">${this._logo(s, true)}<span>${esc(a.channel || a.friendly_name)}</span></div>
          <h2>${esc(p.title)}${live ? `<span class="chip">LIVE</span>` : ""}</h2>
          ${p.subtitle ? `<div class="subtitle">${esc(p.subtitle)}</div>` : ""}
          <div class="meta">
            <span>${esc(this._day(p._s))}, ${this._t(p._s)} – ${this._t(p._e)} (${dur} Min.)</span>
            ${p.category ? `<span class="chip" style="margin:0">${esc(p.category)}</span>` : ""}
            ${p.episode ? `<span class="chip" style="margin:0">${esc(p.episode)}</span>` : ""}
          </div>
          ${live ? `<div class="progress"><div style="width:${(((now - p._s) / (p._e - p._s)) * 100).toFixed(1)}%"></div></div>` : ""}
          ${p.description ? `<p>${esc(p.description)}</p>` : ""}
          ${
            later.length
              ? `<div class="later"><div class="channel" style="cursor:default">Danach auf ${esc(a.channel || a.friendly_name)}</div>${later
                  .map(
                    (q, i) =>
                      `<div data-action="detail" data-entity="${s.entity_id}" data-idx="${this._detail.idx + 1 + i}"><span class="t">${this._t(q._s)}</span><b>${esc(q.title)}</b></div>`
                  )
                  .join("")}</div>`
              : ""
          }
        </div>
      </div>`;
  }

  /* ---------- Interaktion ---------- */

  _onClick(e) {
    const el = e.composedPath().find((n) => n.dataset && n.dataset.action);
    if (!el) return;
    const action = el.dataset.action;
    if (action === "noop") return;
    e.stopPropagation();
    if (action === "view") {
      this._view = el.dataset.view;
    } else if (action === "detail") {
      const idx = Number(el.dataset.idx);
      if (idx < 0) return;
      this._detail = { entity: el.dataset.entity, idx };
    } else if (action === "close") {
      this._closeDetail();
      return;
    } else if (action === "tl") {
      const dir = Number(el.dataset.dir);
      this._tlOffset = dir === 0 ? 0 : this._tlOffset + dir * Math.max(1, Math.floor((Number(this._config.hours) || 3) / 2));
      const wrap = this.shadowRoot.querySelector(".tl-wrap");
      if (wrap) wrap.scrollLeft = 0;
    }
    this._render();
  }
}


/* ===================== Karten-Editor ===================== */

const EDITOR_STYLE = `
:host { display:block; }
.section { margin-top: 20px; }
.section h3 { font-size: .95rem; font-weight: 500; margin: 0 0 4px; color: var(--primary-text-color); display:flex; align-items:center; justify-content:space-between; gap:8px; }
.hint { font-size: .8rem; color: var(--secondary-text-color); margin: 0 0 8px; }
.list { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 10px; overflow: hidden; }
.item { display:flex; align-items:center; gap:10px; padding:6px 8px; background: var(--card-background-color, #fff); border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.2)); user-select:none; }
.item:last-child { border-bottom: none; }
.item.off { opacity: .5; }
.item.dragging { opacity: .35; }
.item.over-top { box-shadow: inset 0 2px 0 var(--primary-color, #03a9f4); }
.item.over-bottom { box-shadow: inset 0 -2px 0 var(--primary-color, #03a9f4); }
.handle { cursor: grab; color: var(--secondary-text-color); display:flex; padding: 4px; touch-action: none; }
.handle:active { cursor: grabbing; }
.pos { width: 20px; text-align: right; font-size: .75rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
.logo { width:32px; height:32px; flex:0 0 32px; border-radius:7px; background: var(--secondary-background-color, rgba(127,127,127,.12)); display:flex; align-items:center; justify-content:center; overflow:hidden; font-size:.65rem; font-weight:700; color: var(--secondary-text-color); }
.logo img { max-width:80%; max-height:80%; object-fit:contain; }
.name { flex: 1 1 auto; min-width:0; }
.name div { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.name .n { font-size: .9rem; color: var(--primary-text-color); }
.name .e { font-size: .72rem; color: var(--secondary-text-color); }
button.ib { all: unset; cursor: pointer; width: 30px; height: 30px; border-radius: 50%; display:flex; align-items:center; justify-content:center; color: var(--secondary-text-color); }
button.ib:hover:not([disabled]) { background: var(--secondary-background-color, rgba(127,127,127,.15)); color: var(--primary-text-color); }
button.ib[disabled] { opacity: .25; cursor: default; }
button.ib:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); }
button.link { all: unset; cursor:pointer; font-size:.8rem; color: var(--primary-color, #03a9f4); }
button.link:hover { text-decoration: underline; }
.toggle { width: 34px; height: 20px; border-radius: 10px; background: var(--disabled-color, #bdbdbd); position: relative; cursor: pointer; flex: 0 0 34px; transition: background .15s; border:none; padding:0; }
.toggle::after { content:""; position:absolute; top:2px; left:2px; width:16px; height:16px; border-radius:50%; background:#fff; transition: left .15s; box-shadow: 0 1px 2px rgba(0,0,0,.3); }
.toggle.on { background: var(--primary-color, #03a9f4); }
.toggle.on::after { left: 16px; }
.empty { padding: 16px; text-align:center; color: var(--secondary-text-color); font-size:.85rem; }
svg { width: 20px; height: 20px; fill: currentColor; }
.section.first { margin-top: 0; }
.seg { display:grid; grid-template-columns: repeat(3, 1fr); gap:8px; }
.seg button { all:unset; box-sizing:border-box; cursor:pointer; border:1.5px solid var(--divider-color, rgba(127,127,127,.3)); border-radius:10px; padding:10px 8px; display:flex; flex-direction:column; align-items:center; gap:4px; text-align:center; color: var(--secondary-text-color); transition: border-color .15s, background .15s, color .15s; }
.seg button:hover { border-color: var(--primary-color, #03a9f4); }
.seg button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
.seg button.active { border-color: var(--primary-color, #03a9f4); background: color-mix(in srgb, var(--primary-color, #03a9f4) 10%, transparent); color: var(--primary-color, #03a9f4); }
.seg svg { width: 26px; height: 26px; }
.seg .l { font-size:.88rem; font-weight:500; color: var(--primary-text-color); }
.seg .active .l { color: var(--primary-color, #03a9f4); }
.seg .s { font-size:.72rem; line-height:1.2; }
.opt { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 2px 0; font-size:.88rem; color: var(--primary-text-color); cursor:pointer; }
.opt small { display:block; color: var(--secondary-text-color); font-size:.75rem; }
.fields { display:grid; grid-template-columns: 1fr 1fr; gap:10px 12px; }
.field { display:flex; flex-direction:column; gap:4px; font-size:.78rem; color: var(--secondary-text-color); }
.field.wide { grid-column: 1 / -1; }
.field input { font: inherit; font-size:.92rem; color: var(--primary-text-color); background: var(--secondary-background-color, rgba(127,127,127,.08)); border:1px solid var(--divider-color, rgba(127,127,127,.3)); border-radius:8px; padding:8px 10px; outline:none; box-sizing:border-box; width:100%; color-scheme: light dark; }
.field input:focus { border-color: var(--primary-color, #03a9f4); }
@media (max-width: 420px) { .seg .s { display:none; } .fields { grid-template-columns: 1fr; } }
`;

const ICONS = {
  drag: "M9,3H11V5H9V3M13,3H15V5H13V3M9,7H11V9H9V7M13,7H15V9H13V7M9,11H11V13H9V11M13,11H15V13H13V11M9,15H11V17H9V15M13,15H15V17H13V15M9,19H11V21H9V19M13,19H15V21H13V19Z",
  up: "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z",
  down: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
};
const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;

const VIEW_OPTIONS = [
  { id: "now", label: "Jetzt", sub: "Was gerade läuft", icon: "M10,16.5V7.5L16,12M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z" },
  { id: "primetime", label: "Abendprogramm", sub: "Was heute Abend läuft", icon: "M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95Z" },
  { id: "timeline", label: "Zeitleiste", sub: "Programm als Raster", icon: "M2,4H10V8H2V4M12,4H22V8H12V4M2,10H6V14H2V10M8,10H18V14H8V10M20,10H22V14H20V10M2,16H14V20H2V16M16,16H22V20H16V16Z" },
];

const FORM_DEFAULTS = { title: "TV-Programm", view: "now", primetime: "20:15", hours: 3, show_tabs: true, show_description: true };

class TvProgrammCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._built = false;
    this._dragId = null;
  }

  setConfig(config) {
    this._config = { ...config };
    this._build();
    this._updateForm();
    this._renderList();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._build();
    // Liste nur neu zeichnen, wenn sich die Senderauswahl ändert
    const key = this._allChannels().map((s) => s.entity_id).join(",");
    if (first || key !== this._channelKey) {
      this._channelKey = key;
      this._renderList();
    }
  }

  /* --- Daten --- */

  _allChannels() {
    if (!this._hass) return [];
    return Object.values(this._hass.states)
      .filter((s) => s.entity_id.startsWith("sensor.") && s.attributes.tv_programm)
      .sort((a, b) => (a.attributes.order ?? 0) - (b.attributes.order ?? 0));
  }

  _configured() {
    const e = this._config.entities;
    return Array.isArray(e) && e.length ? e.map((x) => (typeof x === "string" ? x : x.entity)) : null;
  }

  /** Liste aller Sender in Anzeigereihenfolge: [{id, on}] */
  _items() {
    const all = this._allChannels().map((s) => s.entity_id);
    const conf = this._configured();
    if (!conf) return all.map((id) => ({ id, on: true }));
    const on = conf.filter((id) => all.includes(id) || this._hass?.states[id]);
    const off = all.filter((id) => !on.includes(id));
    return [...on.map((id) => ({ id, on: true })), ...off.map((id) => ({ id, on: false }))];
  }

  _commit(items) {
    const config = { ...this._config };
    const enabled = items.filter((i) => i.on).map((i) => i.id);
    const auto = this._allChannels().map((s) => s.entity_id);
    // Entspricht alles der Standardreihenfolge? Dann Liste weglassen -> neue Sender erscheinen automatisch
    if (enabled.length === auto.length && enabled.every((id, i) => id === auto[i])) delete config.entities;
    else config.entities = enabled;
    this._fire(config);
  }

  _fire(config) {
    this._config = config;
    this._renderList();
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  /* --- Aufbau --- */

  _build() {
    if (this._built) return;
    this._built = true;
    this.shadowRoot.innerHTML = `<style>${EDITOR_STYLE}</style>
      <div class="section first">
        <h3>Ansicht</h3>
        <p class="hint">Was die Karte anzeigen soll.</p>
        <div class="seg" role="radiogroup" aria-label="Ansicht">${VIEW_OPTIONS.map(
          (v) => `<button data-view="${v.id}" role="radio">${svg(v.icon)}<span class="l">${v.label}</span><span class="s">${v.sub}</span></button>`
        ).join("")}</div>
        <label class="opt"><span>Umschalter anzeigen<small>Tabs, um in der Karte zwischen den Ansichten zu wechseln</small></span><button class="toggle" data-key="show_tabs" role="switch" aria-label="Umschalter anzeigen"></button></label>
      </div>
      <div class="section">
        <h3>Darstellung</h3>
        <div class="fields">
          <label class="field wide">Überschrift<input type="text" data-key="title" placeholder="leer = keine Überschrift"></label>
          <label class="field">Abendprogramm um<input type="time" data-key="primetime"></label>
          <label class="field">Stunden in der Zeitleiste<input type="number" min="1" max="12" step="1" data-key="hours"></label>
        </div>
        <label class="opt"><span>Kurzbeschreibung anzeigen<small>in der Ansicht „Jetzt“</small></span><button class="toggle" data-key="show_description" role="switch" aria-label="Kurzbeschreibung anzeigen"></button></label>
      </div>
      <div class="section">
        <h3><span>Sender &amp; Reihenfolge</span><button class="link" id="reset" title="Alle Sender in der Reihenfolge der Integration anzeigen">Zurücksetzen</button></h3>
        <p class="hint">Ziehe Sender am Griff oder nutze die Pfeile. Mit dem Schalter blendest du einen Sender aus.</p>
        <div class="list" id="list"></div>
      </div>`;

    const root = this.shadowRoot;
    root.querySelectorAll(".seg button").forEach((b) =>
      b.addEventListener("click", () => this._set("view", b.dataset.view))
    );
    root.querySelectorAll(".toggle[data-key]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.preventDefault();
        this._set(b.dataset.key, !this._value(b.dataset.key));
      })
    );
    root.querySelectorAll("input[data-key]").forEach((inp) =>
      inp.addEventListener("change", () => {
        const key = inp.dataset.key;
        let val = inp.value.trim();
        if (key === "hours") val = Math.min(12, Math.max(1, parseInt(val, 10) || FORM_DEFAULTS.hours));
        if (key === "primetime" && !/^\d{1,2}:\d{2}$/.test(val)) val = FORM_DEFAULTS.primetime;
        this._set(key, val);
      })
    );

    this.shadowRoot.getElementById("reset").addEventListener("click", () => {
      const config = { ...this._config };
      delete config.entities;
      this._fire(config);
    });

    const list = this.shadowRoot.getElementById("list");
    list.addEventListener("click", (e) => this._onListClick(e));
    list.addEventListener("pointerdown", (e) => this._onPointerDown(e));
  }

  _value(key) {
    return this._config[key] ?? FORM_DEFAULTS[key];
  }

  _set(key, value) {
    const config = { ...this._config, [key]: value };
    this._fire(config);
    this._updateForm();
  }

  _updateForm() {
    const root = this.shadowRoot;
    const view = this._value("view");
    root.querySelectorAll(".seg button").forEach((b) => {
      const on = b.dataset.view === view;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on);
    });
    root.querySelectorAll(".toggle[data-key]").forEach((b) => {
      const on = !!this._value(b.dataset.key);
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on);
    });
    root.querySelectorAll("input[data-key]").forEach((inp) => {
      if (root.activeElement === inp) return; // nicht beim Tippen überschreiben
      const v = String(this._value(inp.dataset.key) ?? "");
      if (inp.value !== v) inp.value = v;
    });
  }

  _renderList() {
    const list = this.shadowRoot.getElementById("list");
    if (!list || !this._hass) return;
    const items = this._items();
    if (!items.length) {
      list.innerHTML = `<div class="empty">Keine Sender gefunden. Richte zuerst die Integration „TV-Programm“ ein.</div>`;
      return;
    }
    const onCount = items.filter((i) => i.on).length;
    let pos = 0;
    list.innerHTML = items
      .map((item, idx) => {
        const st = this._hass.states[item.id];
        const a = st?.attributes || {};
        const name = a.channel || a.friendly_name || item.id;
        const logo = a.logo || a.entity_picture;
        if (item.on) pos += 1;
        return `<div class="item ${item.on ? "" : "off"}" data-id="${esc(item.id)}" data-idx="${idx}">
          <span class="handle" title="Ziehen zum Sortieren" ${item.on ? "" : 'style="visibility:hidden"'}>${svg(ICONS.drag)}</span>
          <span class="pos">${item.on ? pos : ""}</span>
          <span class="logo">${logo ? `<img src="${esc(logo)}" alt="">` : esc(TvProgrammCard.prototype._abbr(name))}</span>
          <span class="name"><div class="n">${esc(name)}</div><div class="e">${esc(item.id)}</div></span>
          <button class="ib" data-move="-1" title="Nach oben" aria-label="${esc(name)} nach oben" ${item.on && pos > 1 ? "" : "disabled"}>${svg(ICONS.up)}</button>
          <button class="ib" data-move="1" title="Nach unten" aria-label="${esc(name)} nach unten" ${item.on && pos < onCount ? "" : "disabled"}>${svg(ICONS.down)}</button>
          <button class="toggle ${item.on ? "on" : ""}" data-toggle role="switch" aria-checked="${item.on}" aria-label="${esc(name)} anzeigen" title="${item.on ? "Ausblenden" : "Anzeigen"}"></button>
        </div>`;
      })
      .join("");
  }

  /* --- Interaktion --- */

  _onListClick(e) {
    const btn = e.composedPath().find((n) => n instanceof HTMLButtonElement);
    if (!btn || btn.disabled) return;
    const row = btn.closest(".item");
    const items = this._items();
    const idx = Number(row.dataset.idx);
    if (btn.hasAttribute("data-toggle")) {
      const item = items[idx];
      item.on = !item.on;
      items.splice(idx, 1);
      // Eingeschaltete ans Ende der aktiven Liste, ausgeschaltete ans Ende
      const lastOn = items.filter((i) => i.on).length;
      items.splice(item.on ? lastOn : items.length, 0, item);
      if (!items.some((i) => i.on)) return; // mindestens ein Sender bleibt sichtbar
      this._commit(items);
      return;
    }
    if (btn.dataset.move) {
      const to = idx + Number(btn.dataset.move);
      if (to < 0 || to >= items.length || !items[to].on) return;
      [items[idx], items[to]] = [items[to], items[idx]];
      this._commit(items);
      this.shadowRoot.querySelector(`.item[data-idx="${to}"] [data-move="${btn.dataset.move}"]`)?.focus();
    }
  }

  // Sortieren per Ziehen – Pointer Events, funktioniert mit Maus und Touch
  _onPointerDown(e) {
    const handle = e.composedPath().find((n) => n.classList?.contains("handle"));
    if (!handle) return;
    const row = handle.closest(".item");
    if (row.classList.contains("off")) return;
    e.preventDefault();
    const list = this.shadowRoot.getElementById("list");
    const rows = [...list.querySelectorAll(".item:not(.off)")];
    const from = Number(row.dataset.idx);
    let target = from;
    row.classList.add("dragging");
    handle.setPointerCapture?.(e.pointerId);

    const move = (ev) => {
      rows.forEach((r) => r.classList.remove("over-top", "over-bottom"));
      let hit = rows[rows.length - 1];
      for (const r of rows) {
        const box = r.getBoundingClientRect();
        if (ev.clientY < box.top + box.height / 2) { hit = r; break; }
        hit = null;
      }
      if (hit) {
        hit.classList.add("over-top");
        target = Number(hit.dataset.idx);
      } else {
        rows[rows.length - 1].classList.add("over-bottom");
        target = rows.length;
      }
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      row.classList.remove("dragging");
      rows.forEach((r) => r.classList.remove("over-top", "over-bottom"));
      let to = target > from ? target - 1 : target;
      if (to === from) return;
      const items = this._items();
      const [item] = items.splice(from, 1);
      items.splice(to, 0, item);
      this._commit(items);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  }
}

if (!customElements.get("tv-programm-card-editor")) {
  customElements.define("tv-programm-card-editor", TvProgrammCardEditor);
}

if (!customElements.get("tv-programm-card")) {
  customElements.define("tv-programm-card", TvProgrammCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "tv-programm-card",
    name: "TV-Programm",
    description: "Zeigt das aktuelle Fernsehprogramm: Jetzt, 20:15 und Zeitleiste.",
    preview: false,
  });
  console.info(`%c TV-PROGRAMM-CARD %c ${CARD_VERSION} `, "background:#03a9f4;color:#fff;border-radius:3px 0 0 3px", "background:#555;color:#fff;border-radius:0 3px 3px 0");
}
