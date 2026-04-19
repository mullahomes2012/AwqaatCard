const CARD_VERSION = "1.0.0";

const PRAYER_ORDER = [
  "fajr_start", "fajr_jamaat",
  "sunrise",
  "zawaal",
  "dhuhr_start", "dhuhr_jamaat",
  "asr_start", "asr_jamaat",
  "maghrib_start", "maghrib_jamaat",
  "isha_start", "isha_jamaat",
  "jumuah",
  "suhoor", "iftaar",
];

const DEFAULT_LABELS = {
  fajr_start:     "Fajr",
  fajr_jamaat:    "Fajr Jama'ah",
  sunrise:        "Sunrise",
  zawaal:         "Zawaal",
  dhuhr_start:    "Dhuhr",
  dhuhr_jamaat:   "Dhuhr Jama'ah",
  asr_start:      "Asr",
  asr_jamaat:     "Asr Jama'ah",
  maghrib_start:  "Maghrib",
  maghrib_jamaat: "Maghrib Jama'ah",
  isha_start:     "Isha",
  isha_jamaat:    "Isha Jama'ah",
  jumuah:         "Jumu'ah",
  suhoor:         "Suhoor",
  iftaar:         "Iftaar",
};

function parseTime(timeStr) {
  if (!timeStr || timeStr === "unavailable" || timeStr === "unknown") return null;
  const now = new Date();
  const formats = [
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/,
    /^(\d{1,2}):(\d{2})\s*(am|pm)$/i,
  ];
  for (const fmt of formats) {
    const m = timeStr.match(fmt);
    if (m) {
      let h = parseInt(m[1]), min = parseInt(m[2]);
      if (m[3] && /pm/i.test(m[3]) && h !== 12) h += 12;
      if (m[3] && /am/i.test(m[3]) && h === 12) h = 0;
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min, 0);
      return d;
    }
  }
  return null;
}

function formatCountdown(ms) {
  if (ms < 0) return null;
  const totalSecs = Math.floor(ms / 1000);
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function getHijriDate() {
  try {
    return new Intl.DateTimeFormat("en-TN-u-ca-islamic", {
      day: "numeric", month: "long", year: "numeric"
    }).format(new Date());
  } catch {
    return "";
  }
}

class AwqaatCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._interval = null;
  }

  static getConfigElement() {
    return document.createElement("awqaat-card-editor");
  }

  static getStubConfig() {
    return { title: "Awqaat", entities: {} };
  }

  setConfig(config) {
    if (!config.entities || typeof config.entities !== "object") {
      throw new Error("Please define entities mapping in card config.");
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

  _getPrayerTimes() {
    if (!this._hass || !this._config.entities) return [];
    const now = new Date();
    const times = [];

    for (const key of PRAYER_ORDER) {
      const entityId = this._config.entities[key];
      if (!entityId) continue;
      const state = this._hass.states[entityId];
      if (!state) continue;
      const timeStr = state.state;
      const dt = parseTime(timeStr);
      const label = (this._config.labels && this._config.labels[key]) ||
                    DEFAULT_LABELS[key] || key;
      times.push({ key, label, timeStr, dt });
    }

    // Sort by time
    times.sort((a, b) => {
      if (!a.dt && !b.dt) return 0;
      if (!a.dt) return 1;
      if (!b.dt) return -1;
      return a.dt - b.dt;
    });

    // Mark passed / next
    let nextSet = false;
    for (const t of times) {
      t.passed = t.dt && t.dt < now;
      t.isNext = false;
    }
    for (const t of times) {
      if (!nextSet && t.dt && t.dt >= now) {
        t.isNext = true;
        nextSet = true;
      }
    }

    return times;
  }

  _render() {
    if (!this._config) return;
    const now = new Date();
    const times = this._getPrayerTimes();
    const next = times.find(t => t.isNext);
    const hijri = getHijriDate();

    const timeStr = now.toLocaleTimeString("en-GB", {
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    const dateStr = now.toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });

    const title = this._config.title || "Awqaat";
    const accentColor = this._config.accent_color || "#2e7d4f";
    const showSeconds = this._config.show_seconds !== false;

    const countdownMs = next && next.dt ? next.dt - now : null;
    const countdown = countdownMs !== null ? formatCountdown(countdownMs) : null;

    const rows = times.map(t => {
      const cd = t.isNext && countdown ? `<span class="cd">${countdown}</span>` : "";
      const cls = t.isNext ? "row next" : t.passed ? "row passed" : "row";
      const dot = t.isNext
        ? `<span class="dot active"></span>`
        : t.passed
        ? `<span class="dot passed"></span>`
        : `<span class="dot"></span>`;
      return `
        <div class="${cls}">
          ${dot}
          <span class="label">${t.label}</span>
          <span class="time">${t.timeStr || "—"}</span>
          ${cd}
        </div>`;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --accent: ${accentColor};
          --accent-light: ${accentColor}22;
          display: block;
          font-family: var(--primary-font-family, sans-serif);
        }
        .card {
          background: var(--ha-card-background, var(--card-background-color, #fff));
          border-radius: var(--ha-card-border-radius, 12px);
          overflow: hidden;
          box-shadow: var(--ha-card-box-shadow, 0 2px 8px rgba(0,0,0,0.1));
        }
        .header {
          background: var(--accent);
          color: #fff;
          padding: 16px 20px 12px;
        }
        .header-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .title {
          font-size: 20px;
          font-weight: 600;
          letter-spacing: 0.5px;
        }
        .clock {
          font-size: 28px;
          font-weight: 300;
          letter-spacing: 2px;
          margin-top: 4px;
        }
        .date {
          font-size: 12px;
          opacity: 0.85;
          margin-top: 2px;
        }
        .hijri {
          font-size: 11px;
          opacity: 0.75;
          margin-top: 1px;
        }
        .next-banner {
          background: var(--accent-light);
          border-left: 3px solid var(--accent);
          padding: 8px 16px;
          font-size: 13px;
          color: var(--primary-text-color);
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .next-banner strong {
          color: var(--accent);
        }
        .next-banner .countdown {
          font-size: 15px;
          font-weight: 600;
          color: var(--accent);
          margin-left: auto;
        }
        .rows {
          padding: 8px 0;
        }
        .row {
          display: flex;
          align-items: center;
          padding: 9px 16px;
          gap: 10px;
          transition: background 0.2s;
        }
        .row.passed {
          opacity: 0.4;
        }
        .row.next {
          background: var(--accent-light);
        }
        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--secondary-text-color, #aaa);
          flex-shrink: 0;
        }
        .dot.active {
          background: var(--accent);
          box-shadow: 0 0 0 3px var(--accent-light);
        }
        .dot.passed {
          background: var(--disabled-color, #ccc);
        }
        .label {
          flex: 1;
          font-size: 14px;
          color: var(--primary-text-color);
        }
        .row.next .label {
          font-weight: 600;
          color: var(--accent);
        }
        .time {
          font-size: 14px;
          font-weight: 500;
          color: var(--primary-text-color);
          min-width: 48px;
          text-align: right;
        }
        .row.next .time {
          color: var(--accent);
        }
        .cd {
          font-size: 11px;
          color: var(--accent);
          background: var(--accent-light);
          border-radius: 10px;
          padding: 2px 7px;
          min-width: 52px;
          text-align: center;
          font-weight: 600;
        }
        .footer {
          padding: 8px 16px;
          font-size: 11px;
          color: var(--secondary-text-color);
          text-align: center;
          border-top: 1px solid var(--divider-color, #eee);
        }
      </style>
      <ha-card class="card">
        <div class="header">
          <div class="header-top">
            <span class="title">${title}</span>
          </div>
          <div class="clock">${timeStr}</div>
          <div class="date">${dateStr}</div>
          ${hijri ? `<div class="hijri">${hijri}</div>` : ""}
        </div>
        ${next ? `
        <div class="next-banner">
          <span>Next: <strong>${next.label}</strong> at <strong>${next.timeStr}</strong></span>
          ${countdown ? `<span class="countdown">${countdown}</span>` : ""}
        </div>` : ""}
        <div class="rows">${rows}</div>
        <div class="footer">Awqaat v${CARD_VERSION} · Mullatech</div>
      </ha-card>
    `;
  }

  getCardSize() {
    return 6;
  }
}

customElements.define("awqaat-card", AwqaatCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "awqaat-card",
  name: "Awqaat",
  description: "Prayer times display with countdown — by Mullatech",
  preview: true,
  documentationURL: "https://github.com/mullahomes2012/awqaat-card",
});

console.info(
  `%c AWQAAT-CARD %c v${CARD_VERSION} `,
  "background:#2e7d4f;color:#fff;padding:2px 6px;border-radius:3px 0 0 3px;font-weight:bold",
  "background:#eee;color:#2e7d4f;padding:2px 6px;border-radius:0 3px 3px 0"
);
