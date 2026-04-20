const DUAL_VERSION = "1.0.0";

const PRAYER_ORDER = [
  ["fajr",    "Fajr"],
  ["sunrise", "Sunrise"],
  ["zawaal",  "Zawaal"],
  ["dhuhr",   "Dhuhr"],
  ["asr",     "Asr"],
  ["maghrib", "Maghrib"],
  ["isha",    "Isha"],
  ["jumuah",  "Jumu'ah"],
  ["suhoor",  "Suhoor"],
  ["iftaar",  "Iftaar"],
];

function parseTime(s) {
  if (!s || s === "unavailable" || s === "unknown") return null;
  const now = new Date();
  const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return null;
  let h = parseInt(m[1]), min = parseInt(m[2]);
  if (m[4] && /pm/i.test(m[4]) && h !== 12) h += 12;
  if (m[4] && /am/i.test(m[4]) && h === 12) h = 0;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0);
}

function formatCountdown(ms) {
  if (ms < 0) return null;
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function getHijriDate(offset) {
  try {
    const d = new Date();
    d.setDate(d.getDate() + (offset || 0));
    return new Intl.DateTimeFormat("en-TN-u-ca-islamic", {
      day: "numeric", month: "long", year: "numeric"
    }).format(d);
  } catch { return ""; }
}

class AwqaatCardDual extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._interval = null;
  }

  static getStubConfig() {
    return {
      title: "Awqaat",
      date_offset: 0,
      left_label: "Start Time",
      right_label: "Jama'ah",
      prayers: [
        { key: "fajr",    label: "Fajr",    start: "", jamaat: "" },
        { key: "sunrise", label: "Sunrise", start: "", jamaat: "" },
        { key: "dhuhr",   label: "Dhuhr",   start: "", jamaat: "" },
        { key: "asr",     label: "Asr",     start: "", jamaat: "" },
        { key: "maghrib", label: "Maghrib", start: "", jamaat: "" },
        { key: "isha",    label: "Isha",    start: "", jamaat: "" },
      ]
    };
  }

  setConfig(config) {
    if (!config.prayers || !Array.isArray(config.prayers)) {
      throw new Error("awqaat-card-dual requires a 'prayers' array.");
    }
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  connectedCallback() {
    this._interval = setInterval(() => this._render(), 1000);
  }

  disconnectedCallback() {
    if (this._interval) clearInterval(this._interval);
  }

  _getState(entityId) {
    if (!entityId || !this._hass) return null;
    const s = this._hass.states[entityId];
    return s ? s.state : null;
  }

  _render() {
    if (!this._config || !this._hass) return;

    const now = new Date();
    const accent = this._config.accent_color || "#2e7d4f";
    const title = this._config.title || "Awqaat";
    const leftLabel = this._config.left_label || "Start Time";
    const rightLabel = this._config.right_label || "Jama'ah";
    const dateOffset = parseInt(this._config.date_offset) || 0;
    const showSeconds = this._config.show_seconds !== false;

    const timeStr = now.toLocaleTimeString("en-GB", {
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    const dateStr = now.toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    const hijri = getHijriDate(dateOffset);

    // Build prayer rows with next detection
    const rows = [];
    for (const p of this._config.prayers) {
      const startVal = this._getState(p.start);
      const jamaatVal = this._getState(p.jamaat);
      const label = p.label || p.key;

      // Determine "next" from jamaat if available, else start
      const refVal = jamaatVal || startVal;
      const refDt = parseTime(refVal);
      const passed = refDt && refDt < now;
      rows.push({ label, startVal, jamaatVal, refDt, passed });
    }

    // Find next prayer
    let nextSet = false;
    for (const r of rows) {
      r.isNext = false;
      if (!nextSet && r.refDt && r.refDt >= now) {
        r.isNext = true;
        nextSet = true;
      }
    }

    const next = rows.find(r => r.isNext);
    const countdownMs = next && next.refDt ? next.refDt - now : null;
    const countdown = countdownMs !== null ? formatCountdown(countdownMs) : null;

    const rowsHtml = rows.map(r => {
      const cls = r.isNext ? "row next" : r.passed ? "row passed" : "row";
      const dot = r.isNext
        ? `<span class="dot active"></span>`
        : r.passed
        ? `<span class="dot done"></span>`
        : `<span class="dot"></span>`;
      const cd = r.isNext && countdown
        ? `<span class="cd">${countdown}</span>`
        : `<span class="cd-placeholder"></span>`;

      return `
        <div class="${cls}">
          ${dot}
          <span class="label">${r.label}</span>
          <span class="start">${r.startVal || "—"}</span>
          <span class="divider"></span>
          <span class="jamaat">${r.jamaatVal || "—"}</span>
          ${cd}
        </div>`;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --accent: ${accent};
          --accent-bg: ${accent}18;
          --accent-mid: ${accent}40;
          display: block;
          font-family: var(--primary-font-family, sans-serif);
        }
        .card {
          background: var(--ha-card-background, var(--card-background-color, #fff));
          border-radius: var(--ha-card-border-radius, 12px);
          overflow: hidden;
          box-shadow: var(--ha-card-box-shadow, 0 2px 8px rgba(0,0,0,0.08));
        }
        .header {
          background: var(--accent);
          color: #fff;
          padding: 14px 16px 10px;
        }
        .header-top {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
        }
        .title { font-size: 18px; font-weight: 600; }
        .clock { font-size: 26px; font-weight: 300; letter-spacing: 1px; margin-top: 2px; }
        .date  { font-size: 11px; opacity: 0.85; margin-top: 1px; }
        .hijri { font-size: 11px; opacity: 0.72; }

        .next-banner {
          background: var(--accent-bg);
          border-left: 3px solid var(--accent);
          padding: 7px 14px;
          font-size: 12px;
          color: var(--primary-text-color);
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .next-banner strong { color: var(--accent); }
        .next-banner .cd-big {
          margin-left: auto;
          font-size: 14px;
          font-weight: 700;
          color: var(--accent);
        }

        /* Column headers */
        .col-headers {
          display: grid;
          grid-template-columns: 10px 1fr 56px 1px 56px 52px;
          padding: 6px 14px 4px;
          border-bottom: 1px solid var(--divider-color, #eee);
        }
        .col-headers .ch {
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--secondary-text-color);
          text-align: center;
        }
        .col-headers .ch.label-h { text-align: left; grid-column: 2; }

        /* Prayer rows */
        .rows { padding: 4px 0 6px; }
        .row {
          display: grid;
          grid-template-columns: 10px 1fr 56px 1px 56px 52px;
          align-items: center;
          padding: 7px 14px;
          gap: 0;
          transition: background 0.2s;
        }
        .row.passed { opacity: 0.38; }
        .row.next   { background: var(--accent-bg); }

        .dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--secondary-text-color, #ccc);
          justify-self: center;
        }
        .dot.active {
          background: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-mid);
        }
        .dot.done { background: var(--disabled-color, #ddd); }

        .label {
          font-size: 13px;
          color: var(--primary-text-color);
          padding-left: 8px;
        }
        .row.next .label { font-weight: 700; color: var(--accent); }

        .start, .jamaat {
          font-size: 13px;
          font-weight: 500;
          text-align: center;
          color: var(--primary-text-color);
        }
        .row.next .start, .row.next .jamaat { color: var(--accent); }
        .jamaat { font-weight: 700; }

        .divider {
          width: 1px;
          height: 18px;
          background: var(--divider-color, #e0e0e0);
          justify-self: center;
        }

        .cd {
          font-size: 10px;
          color: var(--accent);
          background: var(--accent-mid);
          border-radius: 8px;
          padding: 2px 6px;
          text-align: center;
          font-weight: 700;
          justify-self: end;
        }
        .cd-placeholder { width: 40px; }

        .footer {
          padding: 6px 14px;
          font-size: 10px;
          color: var(--secondary-text-color);
          text-align: center;
          border-top: 1px solid var(--divider-color, #eee);
        }
      </style>

      <ha-card class="card">
        <div class="header">
          <div class="header-top">
            <span class="title">${title}</span>
            <span class="clock">${timeStr}</span>
          </div>
          <div class="date">${dateStr}</div>
          ${hijri ? `<div class="hijri">${hijri}</div>` : ""}
        </div>

        ${next ? `
        <div class="next-banner">
          <span>Next: <strong>${next.label}</strong>${next.jamaatVal ? ` · Jama'ah <strong>${next.jamaatVal}</strong>` : next.startVal ? ` at <strong>${next.startVal}</strong>` : ""}</span>
          ${countdown ? `<span class="cd-big">${countdown}</span>` : ""}
        </div>` : ""}

        <div class="col-headers">
          <span></span>
          <span class="ch label-h">Prayer</span>
          <span class="ch">${leftLabel}</span>
          <span></span>
          <span class="ch">${rightLabel}</span>
          <span></span>
        </div>

        <div class="rows">${rowsHtml}</div>

        <div class="footer">Awqaat v${DUAL_VERSION} · Mullatech</div>
      </ha-card>
    `;
  }

  getCardSize() { return 8; }
}

customElements.define("awqaat-card-dual", AwqaatCardDual);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "awqaat-card-dual",
  name: "Awqaat Dual",
  description: "Start times + Jama'ah times side by side — by Mullatech",
  preview: true,
});

console.info(
  `%c AWQAAT-CARD-DUAL %c v${DUAL_VERSION} `,
  "background:#2e7d4f;color:#fff;padding:2px 6px;border-radius:3px 0 0 3px;font-weight:bold",
  "background:#eee;color:#2e7d4f;padding:2px 6px;border-radius:0 3px 3px 0"
);
