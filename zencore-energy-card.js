const ZENCORE_CARD_VERSION = "v2.92";

class ZenCoreEnergyCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = {
      title: "ZENCORE • ÉNERGIE MAISON",
      z1_name: "Hyper 2000",
      z2_name: "SolarFlow 2400 Pro",
      show_flow_labels: true,
      show_phases: true,
      invert_grid: false,
      invert_solar_sys: false,
      entities: {},
      ...(config || {}),
      entities: {
        ...((config && config.entities) || {})
      }
    };

    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this._renderEditor();
    } else {
      this._syncValues();
    }
  }

  set hass(hass) {
    this._hass = hass;
    this._syncHass();
  }

  _entityFields() {
    return [
      { key: "solar_total", label: "PV 1 — Solaire principal (W)", deviceClass: ["power"] },
      { key: "solar_extra_1", label: "PV 2 — Solaire en plus (optionnel, W)", deviceClass: ["power"] },
      { key: "solar_extra_2", label: "PV 3 — Solaire en plus (optionnel, W)", deviceClass: ["power"] },
      { key: "solar_daily", label: "Total solaire jour (kWh / optionnel)", deviceClass: ["energy"] },
      { key: "grid_total", label: "Réseau EDF total (W)", deviceClass: ["power"] },
      { key: "grid_daily", label: "Total EDF jour (kWh / optionnel)", deviceClass: ["energy"] },
      { key: "tempo_day", label: "Capteur EDF Tempo (Bleu / Blanc / Rouge)", deviceClass: null },
      { key: "phase_a", label: "Phase A (W)", deviceClass: ["power"] },
      { key: "phase_b", label: "Phase B (W)", deviceClass: ["power"] },
      { key: "phase_c", label: "Phase C (W)", deviceClass: ["power"] },
      { key: "z1_power", label: "Système 1 — Puissance (W)", deviceClass: ["power"] },
      { key: "z1_soc", label: "Système 1 — Batterie (%)", deviceClass: ["battery"] },
      { key: "z2_power", label: "Système 2 — Puissance (W)", deviceClass: ["power"] },
      { key: "z2_soc", label: "Système 2 — Batterie (%)", deviceClass: ["battery"] }
    ];
  }

  _renderEditor() {
    const solarKeys = ["solar_total", "solar_extra_1", "solar_extra_2", "solar_daily"];
    const gridKeys = ["grid_total", "grid_daily", "tempo_day", "phase_a", "phase_b", "phase_c"];
    const z1Keys = ["z1_power", "z1_soc"];
    const z2Keys = ["z2_power", "z2_soc"];
    const fields = this._entityFields();

    const renderPickerRows = (keys) =>
      keys
        .map((k) => {
          const item = fields.find((f) => f.key === k);
          return `
            <div class="zencore-field">
              <label>${item.label}</label>
              <div class="picker-slot" data-picker-slot="${item.key}"></div>
            </div>
          `;
        })
        .join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          min-width: 340px;
        }
        .zencore-editor {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 4px 0;
          color: var(--primary-text-color, #e2e8f0);
          font-family: var(--paper-font-body1_-_font-family, sans-serif);
        }
        .zencore-box {
          background: var(--card-background-color, rgba(255, 255, 255, 0.03));
          border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
          border-radius: 10px;
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .zencore-box-title {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--primary-color, #38bdf8);
        }
        .zencore-help {
          font-size: 11px;
          color: var(--secondary-text-color, #94a3b8);
          line-height: 1.3;
        }
        .zencore-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 8px;
        }
        .zencore-toggles {
          display: grid;
          grid-template-columns: repeat(2, minmax(150px, 1fr));
          gap: 8px;
        }
        .toggle-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 12px;
          padding: 6px 8px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.03);
        }
        .zencore-field {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }
        label {
          font-size: 11px;
          color: var(--secondary-text-color, #94a3b8);
        }
        input.text-input {
          width: 100%;
          box-sizing: border-box;
          padding: 7px 9px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(148, 163, 184, 0.35));
          background: var(--secondary-background-color, rgba(15, 23, 42, 0.65));
          color: var(--primary-text-color, #ffffff);
          font-size: 12px;
        }
        ha-entity-picker {
          display: block;
          width: 100%;
        }
      </style>

      <div class="zencore-editor">
        <div class="zencore-box">
          <div class="zencore-box-title">1. Titre, Noms & Options Flux (${ZENCORE_CARD_VERSION})</div>
          <div class="zencore-grid">
            <div class="zencore-field">
              <label for="f-title">Titre</label>
              <input id="f-title" class="text-input" type="text" data-field="title" />
            </div>
            <div class="zencore-field">
              <label for="f-z1_name">Nom Système solaire 1</label>
              <input id="f-z1_name" class="text-input" type="text" data-field="z1_name" />
            </div>
            <div class="zencore-field">
              <label for="f-z2_name">Nom Système solaire 2</label>
              <input id="f-z2_name" class="text-input" type="text" data-field="z2_name" />
            </div>
          </div>
          <div class="zencore-toggles">
            <div class="toggle-item">
              <span>Valeurs W sur flux</span>
              <input type="checkbox" data-bool="show_flow_labels" />
            </div>
            <div class="toggle-item">
              <span>Afficher phases A/B/C</span>
              <input type="checkbox" data-bool="show_phases" />
            </div>
            <div class="toggle-item">
              <span>Inverser sens Réseau</span>
              <input type="checkbox" data-bool="invert_grid" />
            </div>
            <div class="toggle-item">
              <span>Inverser sens Système</span>
              <input type="checkbox" data-bool="invert_solar_sys" />
            </div>
          </div>
        </div>

        <div class="zencore-box">
          <div class="zencore-box-title">2. Solaire (Somme PV + Total jour)</div>
          <div class="zencore-help">PV 1 à 3 s'additionnent automatiquement. Ajoute en option le total solaire journalier.</div>
          <div class="zencore-grid">
            ${renderPickerRows(solarKeys)}
          </div>
        </div>

        <div class="zencore-box">
          <div class="zencore-box-title">3. Réseau EDF, Tempo & Triphasé</div>
          <div class="zencore-help">Réseau instantané, total EDF jour optionnel, capteur couleur Tempo et phases A/B/C.</div>
          <div class="zencore-grid">
            ${renderPickerRows(gridKeys)}
          </div>
        </div>

        <div class="zencore-box">
          <div class="zencore-box-title">4. Système solaire 1 & 2</div>
          <div class="zencore-grid">
            ${renderPickerRows(z1Keys)}
            ${renderPickerRows(z2Keys)}
          </div>
        </div>
      </div>
    `;

    this._pickers = {};
    const hasEntityPicker = Boolean(customElements.get("ha-entity-picker"));

    fields.forEach((item) => {
      const slot = this.shadowRoot.querySelector(`[data-picker-slot="${item.key}"]`);
      if (!slot) return;

      if (hasEntityPicker) {
        const picker = document.createElement("ha-entity-picker");
        picker.allowCustomEntity = true;
        picker.includeDomains = ["sensor", "input_text", "input_select"];
        if (item.deviceClass) {
          picker.deviceClass = item.deviceClass;
        }
        picker.addEventListener("value-changed", (ev) => {
          const val = ev && ev.detail ? ev.detail.value : "";
          this._updateEntity(item.key, val || "");
        });
        slot.appendChild(picker);
        this._pickers[item.key] = picker;
      } else {
        const fallback = document.createElement("input");
        fallback.type = "text";
        fallback.className = "text-input";
        fallback.placeholder = "sensor.mon_capteur";
        fallback.addEventListener("change", (ev) => {
          this._updateEntity(item.key, ev.target.value || "");
        });
        slot.appendChild(fallback);
        this._pickers[item.key] = fallback;
      }
    });

    this.shadowRoot.querySelectorAll("[data-field]").forEach((el) => {
      el.addEventListener("input", (ev) => this._onTextChange(ev));
      el.addEventListener("change", (ev) => this._onTextChange(ev));
    });

    this.shadowRoot.querySelectorAll("[data-bool]").forEach((el) => {
      el.addEventListener("change", (ev) => this._onBoolChange(ev));
    });

    this._syncValues();
    this._syncHass();
  }

  _syncHass() {
    if (!this._hass || !this._pickers) return;
    Object.values(this._pickers).forEach((picker) => {
      if ("hass" in picker) {
        picker.hass = this._hass;
      }
    });
  }

  _syncValues() {
    if (!this._config || !this.shadowRoot) return;
    this.shadowRoot.querySelectorAll("[data-field]").forEach((el) => {
      const key = el.getAttribute("data-field");
      el.value = this._config[key] || "";
    });

    this.shadowRoot.querySelectorAll("[data-bool]").forEach((el) => {
      const key = el.getAttribute("data-bool");
      el.checked = Boolean(this._config[key]);
    });

    if (this._pickers) {
      const entities = this._config.entities || {};
      Object.entries(this._pickers).forEach(([key, picker]) => {
        const val = entities[key] || "";
        if (picker.value !== val) {
          picker.value = val;
        }
      });
    }
  }

  _emitConfig(nextConfig) {
    this._config = nextConfig;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: nextConfig },
        bubbles: true,
        composed: true
      })
    );
  }

  _onTextChange(ev) {
    const el = ev.target;
    const fieldKey = el.getAttribute("data-field");
    if (!fieldKey) return;
    this._emitConfig({
      ...this._config,
      entities: { ...(this._config.entities || {}) },
      [fieldKey]: el.value
    });
  }

  _onBoolChange(ev) {
    const el = ev.target;
    const boolKey = el.getAttribute("data-bool");
    if (!boolKey) return;
    this._emitConfig({
      ...this._config,
      entities: { ...(this._config.entities || {}) },
      [boolKey]: Boolean(el.checked)
    });
  }

  _updateEntity(key, rawValue) {
    const val = String(rawValue || "").trim();
    const nextEntities = { ...(this._config.entities || {}) };
    if (val) {
      nextEntities[key] = val;
    } else {
      delete nextEntities[key];
    }

    this._emitConfig({
      ...this._config,
      entities: nextEntities
    });
  }
}

if (!customElements.get("zencore-energy-card-editor")) {
  customElements.define("zencore-energy-card-editor", ZenCoreEnergyCardEditor);
}

class ZenCoreEnergyCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("zencore-energy-card-editor");
  }

  static getStubConfig() {
    return {
      title: "ZENCORE • ÉNERGIE MAISON",
      z1_name: "Hyper 2000",
      z2_name: "SolarFlow 2400 Pro",
      show_flow_labels: true,
      show_phases: true,
      invert_grid: false,
      invert_solar_sys: false,
      entities: {
        grid_total: "sensor.shellypro3em_total_active_power",
        phase_a: "sensor.shellypro3em_phase_a_active_power",
        phase_b: "sensor.shellypro3em_phase_b_active_power",
        phase_c: "sensor.shellypro3em_phase_c_active_power",
        solar_total: "sensor.zendure_total_solar_power",
        z1_power: "sensor.hyper_2000_net_power",
        z1_soc: "sensor.hyper_2000_battery_level",
        z2_power: "sensor.solarflow_2400_pro_net_power",
        z2_soc: "sensor.solarflow_2400_pro_battery_level"
      }
    };
  }

  setConfig(config) {
    if (!config) {
      throw new Error("Configuration invalide");
    }
    this.config = {
      title: "ZENCORE • ÉNERGIE MAISON",
      z1_name: "Hyper 2000",
      z2_name: "SolarFlow 2400 Pro",
      show_flow_labels: true,
      show_phases: true,
      invert_grid: false,
      invert_solar_sys: false,
      entities: {},
      ...config,
      entities: {
        ...((config && config.entities) || {})
      }
    };
    this._panelOpen = false;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this._renderCard();
      this._bindCardEvents();
    }
    this._updateCard();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateCard();
  }

  _num(entityId) {
    if (!entityId || !this._hass || !this._hass.states || !this._hass.states[entityId]) return 0;
    const n = parseFloat(this._hass.states[entityId].state);
    return Number.isNaN(n) ? 0 : n;
  }

  _kWh(entityId) {
    if (!entityId || !this._hass || !this._hass.states || !this._hass.states[entityId]) return null;
    const st = this._hass.states[entityId];
    const raw = parseFloat(st.state);
    if (Number.isNaN(raw)) return null;
    const unit = ((st.attributes && st.attributes.unit_of_measurement) || "").toLowerCase();
    const val = unit === "wh" ? raw / 1000 : raw;
    return `${val.toFixed(2)} kWh`;
  }

  _tempoInfo(entityId) {
    if (!entityId || !this._hass || !this._hass.states || !this._hass.states[entityId]) return null;
    const s = String(this._hass.states[entityId].state || "").toLowerCase();
    if (s.includes("red") || s.includes("rouge") || s === "3") {
      return { label: "TEMPO ROUGE", bg: "rgba(239,68,68,0.22)", fg: "#fca5a5", bd: "rgba(239,68,68,0.55)" };
    }
    if (s.includes("white") || s.includes("blanc") || s === "2") {
      return { label: "TEMPO BLANC", bg: "rgba(248,250,252,0.18)", fg: "#f8fafc", bd: "rgba(248,250,252,0.45)" };
    }
    if (s.includes("blue") || s.includes("bleu") || s === "1") {
      return { label: "TEMPO BLEU", bg: "rgba(59,130,246,0.22)", fg: "#93c5fd", bd: "rgba(59,130,246,0.55)" };
    }
    return { label: `TEMPO ${s.toUpperCase()}`, bg: "rgba(148,163,184,0.16)", fg: "#cbd5e1", bd: "rgba(148,163,184,0.35)" };
  }

  _sumSolar(e) {
    const keys = ["solar_total", "solar_extra_1", "solar_extra_2", "solar_1", "solar_2", "solar_3"];
    return keys.reduce((acc, k) => acc + Math.max(0, this._num(e[k])), 0);
  }

  _fmtW(w) {
    if (Math.abs(w) >= 1000) {
      return `${(w / 1000).toFixed(2)} kW`;
    }
    return `${Math.round(w)} W`;
  }

  _bindCardEvents() {
    if (!this.shadowRoot) return;
    const btn = this.shadowRoot.getElementById("btn-flow-opts");
    const panel = this.shadowRoot.getElementById("flow-opts-panel");
    if (btn && panel) {
      btn.addEventListener("click", () => {
        this._panelOpen = !this._panelOpen;
        panel.classList.toggle("open", this._panelOpen);
      });
    }

    const bindOpt = (id, key) => {
      const el = this.shadowRoot.getElementById(id);
      if (!el) return;
      el.addEventListener("change", () => {
        this.config = { ...this.config, [key]: Boolean(el.checked) };
        this.dispatchEvent(
          new CustomEvent("config-changed", {
            detail: { config: this.config },
            bubbles: true,
            composed: true
          })
        );
        this._updateCard();
      });
    };

    bindOpt("opt-labels", "show_flow_labels");
    bindOpt("opt-phases", "show_phases");
    bindOpt("opt-inv-grid", "invert_grid");
    bindOpt("opt-inv-sys", "invert_solar_sys");
  }

  _renderCard() {
    if (!this.shadowRoot) return;
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .card {
          background: linear-gradient(145deg, #0d111a 0%, #141b29 100%);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          padding: 12px;
          color: #f1f5f9;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.38);
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
          gap: 6px;
          flex-wrap: wrap;
        }
        .title-group {
          display: flex;
          align-items: center;
          gap: 7px;
          min-width: 0;
        }
        .pulse-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 8px #10b981;
          flex-shrink: 0;
        }
        .title {
          font-size: 13px;
          font-weight: 700;
          background: linear-gradient(90deg, #38bdf8, #34d399);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .header-right {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-wrap: wrap;
        }
        .pill-badge {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 999px;
          background: rgba(56, 189, 248, 0.14);
          color: #38bdf8;
          border: 1px solid rgba(56, 189, 248, 0.3);
        }
        .tempo-badge {
          display: none;
          font-size: 10px;
          font-weight: 800;
          padding: 2px 7px;
          border-radius: 999px;
          border: 1px solid transparent;
        }
        .btn-opts {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid rgba(148, 163, 184, 0.35);
          background: rgba(255, 255, 255, 0.06);
          color: #e2e8f0;
          cursor: pointer;
        }
        .btn-opts:hover {
          background: rgba(56, 189, 248, 0.2);
          border-color: #38bdf8;
        }
        .flow-opts-panel {
          display: none;
          grid-template-columns: repeat(2, minmax(120px, 1fr));
          gap: 6px;
          background: rgba(15, 23, 42, 0.85);
          border: 1px solid rgba(148, 163, 184, 0.2);
          border-radius: 10px;
          padding: 8px;
          margin-bottom: 8px;
          font-size: 11px;
        }
        .flow-opts-panel.open {
          display: grid;
        }
        .flow-opt-lbl {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          color: #cbd5e1;
          cursor: pointer;
        }
        .totals-bar {
          display: none;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          margin-bottom: 8px;
        }
        .totals-bar.visible {
          display: grid;
        }
        .total-chip {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 9px;
          padding: 5px 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
        }
        .total-chip span { color: #94a3b8; }
        .total-chip strong { color: #f8fafc; font-weight: 700; }

        .flow-stage {
          position: relative;
          width: 100%;
          height: 196px;
          margin: 2px 0 8px 0;
        }
        svg.flow-lines {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }
        .line-bg {
          fill: none;
          stroke: rgba(255, 255, 255, 0.09);
          stroke-width: 2.2;
          stroke-linecap: round;
        }
        .line-active {
          fill: none;
          stroke-width: 2.8;
          stroke-linecap: round;
          stroke-dasharray: 8 12;
          opacity: 0;
          transition: opacity 0.25s ease, stroke 0.25s ease;
        }
        .flow-forward {
          opacity: 1;
          animation: dashForward var(--flow-speed, 1s) linear infinite;
        }
        .flow-reverse {
          opacity: 1;
          animation: dashReverse var(--flow-speed, 1s) linear infinite;
        }
        @keyframes dashForward {
          to { stroke-dashoffset: -20; }
        }
        @keyframes dashReverse {
          to { stroke-dashoffset: 20; }
        }
        .flow-pill {
          position: absolute;
          transform: translate(-50%, -50%);
          padding: 1px 6px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
          background: rgba(13, 17, 26, 0.94);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #e2e8f0;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          z-index: 2;
        }
        .flow-pill.active {
          opacity: 1;
        }
        #pill-solar-home { top: 20%; left: 68%; }
        #pill-solar-sys  { top: 48%; left: 53%; }
        #pill-grid-home  { top: 43%; left: 32%; }
        #pill-grid-sys   { top: 76%; left: 30%; }
        #pill-sys-home   { top: 76%; left: 70%; }

        .node {
          position: absolute;
          width: 96px;
          background: rgba(22, 30, 46, 0.92);
          border-radius: 11px;
          padding: 5px 7px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          text-align: center;
          z-index: 1;
        }
        .node-solar { top: 0; left: 50%; transform: translateX(-50%); border-color: rgba(250, 204, 21, 0.35); }
        .node-grid  { top: 50%; left: 0; transform: translateY(-50%); border-color: rgba(248, 113, 113, 0.35); }
        .node-home  { top: 50%; right: 0; transform: translateY(-50%); border-color: rgba(56, 189, 248, 0.45); }
        .node-sys   { bottom: 0; left: 50%; transform: translateX(-50%); border-color: rgba(52, 211, 153, 0.35); }
        .node-label {
          font-size: 9px;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          color: #94a3b8;
          font-weight: 600;
        }
        .node-val {
          font-size: 13px;
          font-weight: 800;
          color: #ffffff;
          line-height: 1.2;
        }
        .node-sub {
          font-size: 9px;
          color: #64748b;
        }

        .section-title {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: #94a3b8;
          margin: 7px 0 4px 0;
        }
        .sys-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
        }
        .sys-box {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 10px;
          padding: 7px 8px;
        }
        .sys-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 3px;
          gap: 4px;
        }
        .sys-name {
          font-size: 11px;
          font-weight: 700;
          color: #e2e8f0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .sys-soc {
          font-size: 11px;
          font-weight: 800;
          color: #34d399;
        }
        .progress-track {
          width: 100%;
          height: 5px;
          background: rgba(255, 255, 255, 0.08);
          border-radius: 999px;
          overflow: hidden;
          margin-bottom: 4px;
        }
        .progress-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #10b981, #38bdf8);
        }
        .sys-power {
          font-size: 10px;
          color: #94a3b8;
          display: flex;
          justify-content: space-between;
        }
        .phases-wrap.hidden {
          display: none;
        }
        .phases-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
        }
        .phase-box {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 9px;
          padding: 6px 7px;
        }
        .phase-head {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          font-weight: 700;
          margin-bottom: 2px;
        }
        .p-a { color: #f87171; }
        .p-b { color: #34d399; }
        .p-c { color: #38bdf8; }
        .phase-val {
          font-size: 12px;
          font-weight: 800;
          margin-bottom: 3px;
        }
        .phase-bar {
          height: 3px;
          border-radius: 3px;
          background: rgba(255, 255, 255, 0.08);
          overflow: hidden;
        }
        .phase-bar-fill {
          height: 100%;
        }
      </style>

      <div class="card">
        <div class="header">
          <div class="title-group">
            <div class="pulse-dot"></div>
            <div class="title" id="card-title">ZENCORE • ÉNERGIE MAISON</div>
          </div>
          <div class="header-right">
            <span class="tempo-badge" id="tempo-badge"></span>
            <span class="pill-badge" id="global-badge">AUTONOMIE</span>
            <button class="btn-opts" id="btn-flow-opts" type="button">FLUX</button>
          </div>
        </div>

        <div class="flow-opts-panel" id="flow-opts-panel">
          <label class="flow-opt-lbl"><span>Valeurs W</span><input type="checkbox" id="opt-labels" /></label>
          <label class="flow-opt-lbl"><span>Phases A/B/C</span><input type="checkbox" id="opt-phases" /></label>
          <label class="flow-opt-lbl"><span>Inv. Réseau</span><input type="checkbox" id="opt-inv-grid" /></label>
          <label class="flow-opt-lbl"><span>Inv. Système</span><input type="checkbox" id="opt-inv-sys" /></label>
        </div>

        <div class="totals-bar" id="totals-bar">
          <div class="total-chip" id="chip-solar-day"><span>☀️ Solaire jour</span><strong id="val-solar-day">--</strong></div>
          <div class="total-chip" id="chip-grid-day"><span>⚡ EDF jour</span><strong id="val-grid-day">--</strong></div>
        </div>

        <div class="flow-stage">
          <svg class="flow-lines" viewBox="0 0 400 196" preserveAspectRatio="xMidYMid meet">
            <!-- Solaire -> Maison -->
            <path d="M 200 38 C 200 74, 330 62, 330 98" class="line-bg"/>
            <path id="path-solar-home" d="M 200 38 C 200 74, 330 62, 330 98" class="line-active" stroke="#facc15"/>
            <!-- Solaire -> Batteries -->
            <path d="M 200 38 L 200 156" class="line-bg"/>
            <path id="path-solar-sys" d="M 200 38 L 200 156" class="line-active" stroke="#34d399"/>
            <!-- EDF <-> Maison -->
            <path d="M 96 98 L 304 98" class="line-bg"/>
            <path id="path-grid-home" d="M 96 98 L 304 98" class="line-active" stroke="#f87171"/>
            <!-- EDF -> Batteries (charge directe via le réseau) -->
            <path d="M 48 122 C 48 166, 115 174, 152 174" class="line-bg"/>
            <path id="path-grid-sys" d="M 48 122 C 48 166, 115 174, 152 174" class="line-active" stroke="#fb923c"/>
            <!-- Batteries -> Maison (décharge des batteries vers la maison) -->
            <path d="M 248 174 C 285 174, 352 166, 352 122" class="line-bg"/>
            <path id="path-sys-home" d="M 248 174 C 285 174, 352 166, 352 122" class="line-active" stroke="#a855f7"/>
          </svg>

          <div class="flow-pill" id="pill-solar-home">0 W</div>
          <div class="flow-pill" id="pill-solar-sys">0 W</div>
          <div class="flow-pill" id="pill-grid-home">0 W</div>
          <div class="flow-pill" id="pill-grid-sys">0 W</div>
          <div class="flow-pill" id="pill-sys-home">0 W</div>

          <div class="node node-solar">
            <div class="node-label">☀️ Solaire</div>
            <div class="node-val" id="val-solar">0 W</div>
            <div class="node-sub" id="sub-solar">PV</div>
          </div>

          <div class="node node-grid" id="box-grid">
            <div class="node-label">⚡ EDF</div>
            <div class="node-val" id="val-grid">0 W</div>
            <div class="node-sub" id="sub-grid">Zéro net</div>
          </div>

          <div class="node node-home">
            <div class="node-label">🏠 Maison</div>
            <div class="node-val" id="val-home">0 W</div>
            <div class="node-sub">Conso</div>
          </div>

          <div class="node node-sys">
            <div class="node-label">🔋 Batteries</div>
            <div class="node-val" id="val-sys">0 W</div>
            <div class="node-sub" id="sub-sys">Veille</div>
          </div>
        </div>

        <div class="section-title">Système solaire</div>
        <div class="sys-grid">
          <div class="sys-box">
            <div class="sys-top">
              <span class="sys-name" id="name-z1">Hyper 2000</span>
              <span class="sys-soc" id="soc-z1">0 %</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" id="bar-z1" style="width: 0%"></div>
            </div>
            <div class="sys-power">
              <span id="state-z1">Veille</span>
              <strong id="pwr-z1" style="color:#f8fafc">0 W</strong>
            </div>
          </div>

          <div class="sys-box">
            <div class="sys-top">
              <span class="sys-name" id="name-z2">SolarFlow 2400 Pro</span>
              <span class="sys-soc" id="soc-z2">0 %</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" id="bar-z2" style="width: 0%"></div>
            </div>
            <div class="sys-power">
              <span id="state-z2">Veille</span>
              <strong id="pwr-z2" style="color:#f8fafc">0 W</strong>
            </div>
          </div>
        </div>

        <div class="phases-wrap" id="phases-wrap">
          <div class="section-title">EDF • Shelly Pro 3EM</div>
          <div class="phases-grid">
            <div class="phase-box">
              <div class="phase-head"><span class="p-a">PHASE A</span><span id="pa-tag">IMP</span></div>
              <div class="phase-val" id="pa-val">0 W</div>
              <div class="phase-bar"><div class="phase-bar-fill" id="pa-bar" style="width:0%; background:#f87171"></div></div>
            </div>
            <div class="phase-box">
              <div class="phase-head"><span class="p-b">PHASE B</span><span id="pb-tag">IMP</span></div>
              <div class="phase-val" id="pb-val">0 W</div>
              <div class="phase-bar"><div class="phase-bar-fill" id="pb-bar" style="width:0%; background:#34d399"></div></div>
            </div>
            <div class="phase-box">
              <div class="phase-head"><span class="p-c">PHASE C</span><span id="pc-tag">IMP</span></div>
              <div class="phase-val" id="pc-val">0 W</div>
              <div class="phase-bar"><div class="phase-bar-fill" id="pc-bar" style="width:0%; background:#38bdf8"></div></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _setText(id, text) {
    const el = this.shadowRoot && this.shadowRoot.getElementById(id);
    if (el) el.textContent = text;
  }

  _flowSpeed(watts) {
    const absW = Math.abs(watts);
    if (absW >= 2500) return "0.45s";
    if (absW >= 1000) return "0.7s";
    if (absW >= 300) return "1s";
    return "1.4s";
  }

  _setFlow(id, mode, color, watts = 0, pillId = null, prefix = "", showLabels = true, minW = 1) {
    const absW = Math.abs(Number(watts) || 0);
    const activeMode = absW >= minW ? mode : "none";

    const el = this.shadowRoot && this.shadowRoot.getElementById(id);
    if (el) {
      el.classList.remove("flow-forward", "flow-reverse");
      el.style.removeProperty("--flow-speed");
      if (color) el.setAttribute("stroke", color);
      if (activeMode === "forward") {
        el.style.setProperty("--flow-speed", this._flowSpeed(absW));
        el.classList.add("flow-forward");
      } else if (activeMode === "reverse") {
        el.style.setProperty("--flow-speed", this._flowSpeed(absW));
        el.classList.add("flow-reverse");
      }
    }

    if (pillId && this.shadowRoot) {
      const pill = this.shadowRoot.getElementById(pillId);
      if (!pill) return;
      if (!showLabels || activeMode === "none") {
        pill.classList.remove("active");
        pill.textContent = "";
      } else {
        pill.textContent = `${prefix}${this._fmtW(absW)}`;
        pill.style.color = color || "#e2e8f0";
        pill.style.borderColor = color ? `${color}88` : "rgba(255,255,255,0.2)";
        pill.classList.add("active");
      }
    }
  }

  _updateCard() {
    if (!this.config || !this.shadowRoot) return;
    const e = this.config.entities || {};
    const showLabels = this.config.show_flow_labels !== false;
    const showPhases = this.config.show_phases !== false;
    const invGrid = this.config.invert_grid ? -1 : 1;
    const invSys = this.config.invert_solar_sys ? -1 : 1;

    const cLabels = this.shadowRoot.getElementById("opt-labels");
    const cPhases = this.shadowRoot.getElementById("opt-phases");
    const cInvGrid = this.shadowRoot.getElementById("opt-inv-grid");
    const cInvSys = this.shadowRoot.getElementById("opt-inv-sys");
    if (cLabels) cLabels.checked = showLabels;
    if (cPhases) cPhases.checked = showPhases;
    if (cInvGrid) cInvGrid.checked = Boolean(this.config.invert_grid);
    if (cInvSys) cInvSys.checked = Boolean(this.config.invert_solar_sys);

    this._setText("card-title", this.config.title || "ZENCORE • ÉNERGIE MAISON");
    this._setText("name-z1", this.config.z1_name || "Hyper 2000");
    this._setText("name-z2", this.config.z2_name || "SolarFlow 2400 Pro");

    const phasesWrap = this.shadowRoot.getElementById("phases-wrap");
    if (phasesWrap) {
      phasesWrap.classList.toggle("hidden", !showPhases);
    }

    if (!this._hass) return;

    const tempoBadge = this.shadowRoot.getElementById("tempo-badge");
    const tempo = this._tempoInfo(e.tempo_day);
    if (tempoBadge) {
      if (tempo) {
        tempoBadge.style.display = "inline-block";
        tempoBadge.textContent = tempo.label;
        tempoBadge.style.background = tempo.bg;
        tempoBadge.style.color = tempo.fg;
        tempoBadge.style.borderColor = tempo.bd;
      } else {
        tempoBadge.style.display = "none";
      }
    }

    const solarDay = this._kWh(e.solar_daily);
    const gridDay = this._kWh(e.grid_daily);
    const totalsBar = this.shadowRoot.getElementById("totals-bar");
    const chipSolar = this.shadowRoot.getElementById("chip-solar-day");
    const chipGrid = this.shadowRoot.getElementById("chip-grid-day");

    if (totalsBar && chipSolar && chipGrid) {
      if (solarDay || gridDay) {
        totalsBar.classList.add("visible");
        chipSolar.style.display = solarDay ? "flex" : "none";
        chipGrid.style.display = gridDay ? "flex" : "none";
        if (solarDay) this._setText("val-solar-day", solarDay);
        if (gridDay) this._setText("val-grid-day", gridDay);
      } else {
        totalsBar.classList.remove("visible");
      }
    }

    // 1. Réseau EDF
    const pa = this._num(e.phase_a) * invGrid;
    const pb = this._num(e.phase_b) * invGrid;
    const pc = this._num(e.phase_c) * invGrid;
    const hasGridTotal = Boolean(e.grid_total && String(e.grid_total).trim() !== "");
    const gridTotal = hasGridTotal ? this._num(e.grid_total) * invGrid : pa + pb + pc;

    // 2. Solaire total
    const solar = this._sumSolar(e);

    // 3. Batteries (chaque système séparé : > 0 = décharge vers maison, < 0 = charge batterie)
    const z1Power = this._num(e.z1_power) * invSys;
    const z1Soc = this._num(e.z1_soc);
    const z2Power = this._num(e.z2_power) * invSys;
    const z2Soc = this._num(e.z2_soc);
    const sysNet = z1Power + z2Power;

    const batToHome = Math.max(0, z1Power) + Math.max(0, z2Power);
    const batChargeTotal = Math.max(0, -z1Power) + Math.max(0, -z2Power);

    // Répartition de la charge batterie : PV en priorité, puis EDF uniquement si EDF importe réellement
    const solarToBat = Math.min(solar, batChargeTotal);
    const gridImportTotal = Math.max(0, gridTotal);
    const gridExportTotal = Math.max(0, -gridTotal);
    const gridToBat = Math.min(gridImportTotal, Math.max(0, batChargeTotal - solarToBat));

    // Répartition du PV restant (vers maison ou surplus injecté)
    const solarRemaining = Math.max(0, solar - solarToBat);
    const solarToHome = solarRemaining;

    // Import EDF restant pour la maison (hors charge batterie)
    const gridToHome = Math.max(0, gridImportTotal - gridToBat);

    // Consommation maison réelle
    const homeLoad = Math.max(0, solarToHome + gridToHome + batToHome - gridExportTotal);

    const extraCount = ["solar_extra_1", "solar_extra_2", "solar_1", "solar_2", "solar_3"].filter(
      (k) => e[k] && String(e[k]).trim() !== ""
    ).length;

    this._setText("val-solar", this._fmtW(solar));
    this._setText(
      "sub-solar",
      extraCount > 0 ? `${extraCount + (e.solar_total ? 1 : 0)} sources PV` : "Production PV"
    );
    this._setText("val-grid", this._fmtW(Math.abs(gridTotal)));
    this._setText("val-home", this._fmtW(homeLoad));
    this._setText("val-sys", this._fmtW(Math.abs(sysNet)));

    const badge = this.shadowRoot.getElementById("global-badge");
    const boxGrid = this.shadowRoot.getElementById("box-grid");

    // --- FLUX 1 : RÉSEAU <-> MAISON (seuil 1 W pour afficher tout ce qui tourne) ---
    if (gridToHome >= 1) {
      this._setText("sub-grid", gridToBat >= 1 ? "EDF → Maison/Bat" : "EDF → Maison");
      if (boxGrid) boxGrid.style.borderColor = "rgba(248, 113, 113, 0.5)";
      if (badge) {
        badge.textContent = "IMPORT EDF";
        badge.style.color = "#f87171";
        badge.style.background = "rgba(248, 113, 113, 0.15)";
        badge.style.borderColor = "rgba(248, 113, 113, 0.35)";
      }
      this._setFlow("path-grid-home", "forward", "#f87171", gridToHome, "pill-grid-home", "→ ", showLabels, 1);
    } else if (gridExportTotal >= 1) {
      this._setText("sub-grid", "Injection EDF");
      if (boxGrid) boxGrid.style.borderColor = "rgba(52, 211, 153, 0.5)";
      if (badge) {
        badge.textContent = "INJECTION";
        badge.style.color = "#34d399";
        badge.style.background = "rgba(52, 211, 153, 0.15)";
        badge.style.borderColor = "rgba(52, 211, 153, 0.35)";
      }
      this._setFlow("path-grid-home", "reverse", "#34d399", gridExportTotal, "pill-grid-home", "← ", showLabels, 1);
    } else if (gridToBat >= 1) {
      this._setText("sub-grid", "EDF → Batteries");
      if (boxGrid) boxGrid.style.borderColor = "rgba(251, 146, 60, 0.5)";
      if (badge) {
        badge.textContent = "CHARGE EDF";
        badge.style.color = "#fb923c";
        badge.style.background = "rgba(251, 146, 60, 0.15)";
        badge.style.borderColor = "rgba(251, 146, 60, 0.35)";
      }
      this._setFlow("path-grid-home", "none", null, 0, "pill-grid-home", "", showLabels, 1);
    } else {
      this._setText("sub-grid", "Zéro net");
      if (boxGrid) boxGrid.style.borderColor = "rgba(56, 189, 248, 0.4)";
      if (badge) {
        badge.textContent = "AUTONOMIE";
        badge.style.color = "#38bdf8";
        badge.style.background = "rgba(56, 189, 248, 0.15)";
        badge.style.borderColor = "rgba(56, 189, 248, 0.35)";
      }
      this._setFlow("path-grid-home", "none", null, 0, "pill-grid-home", "", showLabels, 1);
    }

    // --- FLUX 2 : EDF -> BATTERIES ---
    this._setFlow(
      "path-grid-sys",
      gridToBat >= 5 ? "forward" : "none",
      "#fb923c",
      gridToBat,
      "pill-grid-sys",
      "EDF → ",
      showLabels,
      5
    );

    // --- FLUX 3 : SOLAIRE -> MAISON ---
    this._setFlow(
      "path-solar-home",
      solarToHome >= 1 ? "forward" : "none",
      "#facc15",
      solarToHome,
      "pill-solar-home",
      "",
      showLabels,
      1
    );

    // --- FLUX 4 : SOLAIRE -> BATTERIES ---
    this._setFlow(
      "path-solar-sys",
      solarToBat >= 1 ? "forward" : "none",
      "#34d399",
      solarToBat,
      "pill-solar-sys",
      "PV → ",
      showLabels,
      1
    );

    // --- FLUX 5 : BATTERIES -> MAISON ---
    this._setFlow(
      "path-sys-home",
      batToHome >= 1 ? "forward" : "none",
      "#a855f7",
      batToHome,
      "pill-sys-home",
      "→ ",
      showLabels,
      1
    );

    if (batToHome >= 1 && batChargeTotal >= 1) {
      this._setText("sub-sys", "Charge & Décharge");
    } else if (batToHome >= 1) {
      this._setText("sub-sys", "Batteries → Maison");
    } else if (batChargeTotal >= 1) {
      this._setText("sub-sys", gridToBat >= 5 ? "Charge EDF/PV" : "Charge PV");
    } else {
      this._setText("sub-sys", "Veille");
    }

    this._updateSystem("z1", this.config.z1_name || "Hyper 2000", z1Soc, z1Power);
    this._updateSystem("z2", this.config.z2_name || "SolarFlow 2400 Pro", z2Soc, z2Power);

    if (showPhases) {
      this._updatePhase("pa", pa, "#f87171");
      this._updatePhase("pb", pb, "#34d399");
      this._updatePhase("pc", pc, "#38bdf8");
    }
  }

  _updateSystem(prefix, name, soc, power) {
    this._setText(`name-${prefix}`, name);
    this._setText(`soc-${prefix}`, `${Math.round(soc)} %`);
    this._setText(`pwr-${prefix}`, this._fmtW(Math.abs(power)));

    const barEl = this.shadowRoot && this.shadowRoot.getElementById(`bar-${prefix}`);
    if (barEl) {
      barEl.style.width = `${Math.min(100, Math.max(0, soc))}%`;
    }

    const stateEl = this.shadowRoot && this.shadowRoot.getElementById(`state-${prefix}`);
    if (stateEl) {
      if (power >= 1) {
        stateEl.textContent = "⚡ → Maison";
        stateEl.style.color = "#a855f7";
      } else if (power <= -1) {
        stateEl.textContent = "🔋 En charge";
        stateEl.style.color = "#34d399";
      } else {
        stateEl.textContent = "Veille";
        stateEl.style.color = "#64748b";
      }
    }
  }

  _updatePhase(prefix, watts, defaultColor) {
    this._setText(`${prefix}-val`, this._fmtW(watts));
    const tagEl = this.shadowRoot && this.shadowRoot.getElementById(`${prefix}-tag`);
    const barEl = this.shadowRoot && this.shadowRoot.getElementById(`${prefix}-bar`);

    const pct = Math.min(100, (Math.abs(watts) / 3500) * 100);
    if (barEl) {
      barEl.style.width = `${pct}%`;
    }

    if (tagEl && barEl) {
      if (watts < -1) {
        tagEl.textContent = "INJ";
        tagEl.style.color = "#34d399";
        barEl.style.background = "#34d399";
      } else {
        tagEl.textContent = "IMP";
        tagEl.style.color = "#94a3b8";
        barEl.style.background = defaultColor;
      }
    }
  }

  getCardSize() {
    return 4;
  }
}

if (!customElements.get("zencore-energy-card")) {
  customElements.define("zencore-energy-card", ZenCoreEnergyCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c && c.type === "zencore-energy-card")) {
  window.customCards.push({
    type: "zencore-energy-card",
    name: `ZenCore Energy Flow ${ZENCORE_CARD_VERSION}`,
    description: "Flux énergétique maison, EDF Shelly Pro 3EM triphasé et batteries",
    preview: true,
    editor: "zencore-energy-card-editor"
  });
}
