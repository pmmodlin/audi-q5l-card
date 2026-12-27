const kinds = {
  driver_door: ["car-door", "Открыта водительская дверь", "Закрыта водительская дверь"],
  front_pass_door: ["car-door", "Открыта передняя пассажирская дверь", "Закрыта передняя пассажирская дверь"],
  rear_left_door: ["car-door", "Открыта задняя левая дверь", "Закрыта задняя левая дверь"],
  rear_right_door: ["car-door", "Открыта задняя правая дверь", "Закрыта задняя правая дверь"],
  hood: ["car", "Открыт капот", "Закрыт капот"],
  trunk: ["car-back", "Открыт багажник", "Закрыт багажник"],
  central_lock: ["key", "Центральный замок отперт", "Центральный замок заперт"],
  guard: ["shield-check", "Audi поставлена на охрану", "Audi снята с охраны"],
  alarm: ["alarm-light", "Сработала сигнализация", "Тревога завершилась"],
  ignition: ["engine", "Включено зажигание", "Выключено зажигание"],
  valet: ["wrench", "Включён сервисный режим", "Выключен сервисный режим"],
  connection: ["connection", "Связь с Audi восстановлена", "Потеряна связь с Audi"]
};
const markup = `<style>
:host{display:block;color:var(--primary-text-color)}
ha-card{display:block;padding:16px;background:color-mix(in srgb,var(--ha-card-background,var(--card-background-color,#fff)) 75%,transparent);backdrop-filter:blur(3px) brightness(1.35);-webkit-backdrop-filter:blur(3px) brightness(1.35)}
header,.row,.disc{display:flex;align-items:center}header{gap:12px}
h2,h3,p{margin:0}h2{font-size:16px;font-weight:600;line-height:20px}p,h3,.status{font-size:12px;line-height:16px;color:var(--secondary-text-color)}h3{margin:14px 0 6px;font-weight:600}
.disc{justify-content:center;flex:none;width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--tone) 18%,transparent);color:var(--tone)}
header .disc{width:42px;height:42px;--tone:var(--primary-color,#2f9bf0);--mdc-icon-size:22px}
button{width:100%;margin-top:4px;min-height:44px;background:transparent;color:var(--primary-color);border:0;font:inherit;font-weight:500;cursor:pointer}
.row{gap:10px;padding:8px 10px;margin-bottom:4px;border-radius:14px;background:color-mix(in srgb,var(--tone) 10%,transparent);font-size:13px;font-weight:600;line-height:18px}
.row ha-icon{--mdc-icon-size:18px}time{margin-inline-start:auto;white-space:nowrap;font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--secondary-text-color)}.status:not(:empty){margin-top:12px}
</style><ha-card><header><span class="disc" aria-hidden="true"><ha-icon icon="mdi:history"></ha-icon></span><div><h2>Журнал Audi</h2><p>События за последние 7 дней</p></div></header><div class="status" role="status">Загрузка событий…</div><div class="list" id="events" role="region" aria-label="События Audi"></div><button hidden type="button" aria-controls="events"></button></ha-card>`;
function describe(key, prev, next) {
  if (prev === next || [prev,next].some(v => !v || v === "unavailable" || v === "unknown")) return;
  if (key === "tracker") {
    const text = next === "home" ? "Audi вернулась домой" : next !== "not_home" ? "Audi в зоне «" + next + "»" : prev === "home" ? "Audi покинула дом" : "Audi покинула зону «" + prev + "»";
    return ["map-marker", text, "var(--primary-color,#2f9bf0)"];
  }
  const spec = kinds[key];
  if (!spec || ![prev,next].every(v => v === "on" || v === "off")) return;
  const on = next === "on";
  let tone;
  if (key === "alarm" && on) tone = "var(--error-color,#f0483e)";
  else if (key === "ignition" || key === "valet") tone = on ? "var(--primary-color,#2f9bf0)" : "var(--secondary-text-color)";
  else {
    const good = key === "guard" || key === "connection" ? on : !on;
    tone = good ? "var(--success-color,#30b566)" : "var(--warning-color,#ff9800)";
  }
  return [spec[0], spec[on ? 1 : 2], tone];
}
class AudiActivityCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"}).innerHTML = markup;
  }
  setConfig(config) {
    const doors = config.doors_only === true;

    this.doors = doors;
    this.labels=new Map()
    for(const k of Object.keys(kinds)){
      if(!doors||k.endsWith('_door'))this.labels.set(config.ids[k],k)
    }
    if(!doors&&config.tracker)this.labels.set(config.tracker,'tracker')
    this.ids=[...this.labels.keys()]
    this.limit = doors ? 20 : 8;
    this.signature = null;
    this.shadowRoot.querySelector("h2").textContent = doors ? "Журнал дверей Audi" : "Журнал Audi";
    this.shadowRoot.querySelector("button").onclick = () => {
      this.limit = this.shown + 20;
      this.renderEvents(this.events, this._hass.config.time_zone);
    };
  }
  getCardSize() { return 7; }
  set hass(value) {
    this._hass = value;
    if (this.isConnected && !this.timer) this.start();
  }
  connectedCallback() { if (this._hass && !this.timer) this.start(); }
  disconnectedCallback() { clearInterval(this.timer); this.timer = null; }
  start() {
    this.timer = setInterval(() => this.refresh(), 30000);
    this.refresh();
  }
  async refresh() {
    if (this.loading || document.hidden) return;
    this.loading = true;
    const status = this.shadowRoot.querySelector(".status");
    try {
      const now = Date.now();
      const history = await this._hass.callWS({type:"history/history_during_period", start_time:new Date(now - 7*86400000).toISOString(), end_time:new Date(now).toISOString(), entity_ids:this.ids, minimal_response:true, no_attributes:true});
      const events = [];
      for (const [id,rows] of Object.entries(history)) {
        // First row is the baseline; attribute updates and reconnect snapshots are not car events.
        for (let i=1; i<rows.length; i++) {
          const entry = describe(this.labels.get(id), rows[i-1].s, rows[i].s);
          if (entry) events.push([rows[i].lu, ...entry]);
        }
      }
      events.sort((a,b) => b[0]-a[0]);
      const zone = this._hass.config.time_zone;
      const signature = JSON.stringify([zone,events]);
      if (this.signature !== signature) {
        this.events = events;
        this.renderEvents(events,zone);
        this.signature = signature;
      }
      status.textContent = events.length ? "" : "За последние 7 дней событий не зарегистрировано.";
    } catch {
      status.textContent = "Не удалось обновить историю. Повтор через 30 секунд.";
    } finally { this.loading = false; }
  }
  renderEvents(events,timeZone) {
    const day = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",timeZone});
    const clock = new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",second:"2-digit",timeZone});
    const fragment = document.createDocumentFragment();
    let lastDay = "";
    // Не разрываем события за одну секунду на границе страницы.
    let n = Math.min(this.limit, events.length);
    while (n < events.length && Math.floor(events[n][0]) === Math.floor(events[n-1][0])) n++;
    this.shown = n;
    const more = this.shadowRoot.querySelector("button");
    more.hidden = n === events.length;
    more.textContent = "Показать ещё · " + n + " из " + events.length;
    for (const [timestamp,icon,text,tone] of events.slice(0,n)) {
      const date = new Date(timestamp*1000), label = day.format(date);
      if (label !== lastDay) {
        const heading = document.createElement("h3");
        heading.textContent = label;
        fragment.append(heading);
        lastDay = label;
      }
      const row = document.createElement("div");
      row.className = "row";
      row.style.setProperty("--tone",tone);
      row.innerHTML = '<span class="disc" aria-hidden="true"><ha-icon></ha-icon></span><span class="event"></span><time></time>';
      row.querySelector("ha-icon").setAttribute("icon","mdi:"+icon);
      row.querySelector(".event").textContent = text;
      const time = row.querySelector("time");
      time.dateTime = date.toISOString();
      time.textContent = clock.format(date);
      fragment.append(row);
    }
    this.shadowRoot.querySelector(".list").replaceChildren(fragment);
  }
}
if (!customElements.get("q5l-audi-activity-card")) customElements.define("q5l-audi-activity-card",AudiActivityCard);
