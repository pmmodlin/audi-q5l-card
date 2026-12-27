// Audi: штатная карта HA и история координат за выбранные минуты (Москва).
const minute = ms => new Date(ms + 3*3600000).toISOString().slice(0,16);
const instant = text => Date.parse(text + ":00+03:00");
const day = 86400000;
const signals = ["ignition","guard","alarm","speed","rpm","odometer"];
function fix(row) {
  const {s,a,lu} = row;
  const lat = a?.latitude, lon = a?.longitude;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180 ||
      (!lat && !lon) || s==="unavailable" || s==="unknown") return;
  if (a.gps_state!=null && a.gps_state!=="Actual") return;
  return {lat,lon,lu};
}
function parked(t) {
  return t.guard==="on" && t.ignition==="off" && t.alarm==="off" && t.rpm==="0" && t.speed==="0";
}
function distance(a,b) {
  return 111195*Math.hypot(a.lat-b.lat,(a.lon-b.lon)*Math.cos(a.lat*Math.PI/180));
}
// Привязка к стоянке сбрасывается при признаках движения, даже если GPS отсутствует.
function sample(track,row,t) {
  const point=fix(row);
  const stopped=parked(t) && Number(row.a?.speed ?? 0)===0;
  if (!stopped || t.odometer!==track.odo) track.anchor=null;
  track.odo=t.odometer;
  track.stopped=stopped;
  if (!point) return;
  if (stopped) {
    if (track.anchor && distance(point,track.anchor)>150) return;
    track.anchor ??= point;

  }
  track.last=point;
  return point;
}
function when(point) {
  return new Date(point.lu*1000).toLocaleString("ru-RU",{timeZone:"Europe/Moscow",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"})+" МСК";
}
class AudiRouteMap extends HTMLElement {
  constructor() {
    super();
    this.request = 0;
    const root = this.attachShadow({mode:"open"});
    root.innerHTML = [
      '<style>',
      ':host{display:block;min-width:0;color:var(--primary-text-color);container-type:inline-size}',
      'ha-card{display:block;overflow:hidden}',
      'form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;padding:14px 16px 12px}',
      'label{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;min-width:0;font:500 13px/18px var(--primary-font-family,sans-serif)}',
      'input,button{box-sizing:border-box;min-width:0;width:100%;height:44px;font:inherit;color:inherit;border-radius:12px;border:0}',
      'label span{min-width:0;padding:0 10px;border-radius:12px;background:var(--secondary-background-color)}input{display:block;max-width:100%;padding:0;background:transparent;line-height:44px;font-size:16px;font-variant-numeric:tabular-nums;color-scheme:var(--audi-scheme,light)}',
      'button{cursor:pointer;background:var(--primary-color);color:var(--text-primary-color,#fff);font-weight:600;font-size:14px}',
      'button[type=button]{color:var(--primary-text-color);background:var(--secondary-background-color)}',
      'button:hover{filter:brightness(.94)}button:active{filter:brightness(.87)}button:disabled{opacity:.6;cursor:wait}',
      ':focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}',
      'output{grid-column:1/-1;color:var(--secondary-text-color);font-size:13px;line-height:18px}',
      'output.error{color:var(--error-color)}',
      '.map{height:clamp(300px,85cqw,430px);overflow:hidden}.map:empty{display:none}',
      'ha-map,hui-map-card{display:block;height:100%;width:100%;--ha-card-border-width:0;--ha-card-border-radius:0px;--ha-card-box-shadow:none}',
      '@container (max-width:535px){label{grid-column:1/-1;grid-template-columns:32px minmax(0,1fr);align-items:center}form{gap:8px;padding:12px}}',
      '</style>',
      '<ha-card><form><label>С<span><input type="datetime-local" required></span></label><label>До<span><input type="datetime-local" required></span></label>',
      '<button type="submit">Показать маршрут</button><button type="button">Сейчас</button>',
      '<output role="status" aria-live="polite"></output></form><div class="map"></div></ha-card>'
    ].join("");
    [this.from,this.to] = root.querySelectorAll("input");
    this.area = root.querySelector(".map");
    this.status = root.querySelector("output");
    this.submit = root.querySelector("button");
    root.querySelector("form").onsubmit = e => { e.preventDefault(); this.route(); };
    root.querySelector("button[type=button]").onclick = () => this.current();
    root.querySelector("form").oninput = () => {
      if (!this.showingLive) this.live();
    };
  }
  setConfig(config) {
    if (!config.entity) throw Error("Нужен GPS-трекер Audi");
    // Only the embedded Audi panel uses this layout. Standalone cards keep their form.
    if(config.cockpit && !this.embedded) {
      this.embedded=true;
      const root=this.shadowRoot, form=root.querySelector("form");
      const css=document.createElement("style");
      css.textContent=`
        :host{--primary-text-color:#f6f7fa;--secondary-text-color:#c3ccd9;--secondary-background-color:#292c35;--primary-color:#326ca5;--error-color:#ff7a86;text-align:left}
        ha-card{background:#101116;color:#fff;border-radius:0;border:0;box-shadow:none}
        form{padding:10px 12px;gap:8px;align-items:center}
        output{grid-column:1/-1;min-width:0;font:500 12px/1.35 system-ui}
        .bar{display:flex;align-items:center;justify-content:space-between;gap:10px;grid-column:1/-1}
        .bar button{width:auto;flex:none;height:36px;font-size:13px;border-radius:8px;padding:0 12px}
        .bar button:after{content:'';display:inline-block;width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg);margin-left:10px}
        .bar button[aria-expanded=true]:after{transform:translateY(1px) rotate(225deg)}
        form:not(.expanded)>:not(.bar){display:none}
        label span,button{border-radius:8px}
        label{font-size:13px;grid-template-columns:24px minmax(0,1fr);align-items:center}
        input{color-scheme:dark}
        button{font-size:clamp(12px,3.8cqw,14px)}
        button[type=submit]{background:#e8edf5;color:#111721}
        .map{height:clamp(290px,74cqw,420px)}
        @container(max-width:610px){label{grid-column:1/-1}}
      `;
      const bar=document.createElement("div"),toggle=document.createElement("button");
      bar.className="bar";
      toggle.type="button";
      toggle.textContent="Маршрут";
      toggle.setAttribute("aria-expanded","false");
      toggle.onclick=()=>toggle.setAttribute("aria-expanded",String(form.classList.toggle("expanded")));
      bar.append(this.status,toggle);
      form.prepend(bar);
      root.append(css);
    }

    if (this.entity === config.entity) return;
    this.entity = config.entity;
    this.car = "Audi";
    this.signals = signals;
    this.keys = signals.map(s=>config.ids[s]);
    this.track = null;
    this.zoom = config.default_zoom || 15;
    this.current();
  }
  set hass(hass) {
    this.ha = hass;
    const scheme = this.embedded || hass.themes.darkMode ? "dark" : "light";
    if (this.scheme !== scheme) {
      this.scheme = scheme;
      this.style.setProperty("--audi-scheme",scheme);
    }
    if (!this.showingLive) return;
    if (this.waitHass) { this.live(); return; }
    if (!this.track || this.fetching) return;
    const row=hass.states[this.entity];
    const telemetry=this.keys.map(key=>hass.states[key]?.state);
    const signature=[row?.last_updated,...telemetry].join("|");
    if (signature!==this.signature) {
      this.signature=signature;
      const t=Object.fromEntries(this.signals.map((name,i)=>[name,telemetry[i]]));
      const ok=sample(this.track,{s:row?.state,a:row?.attributes,lu:Date.parse(row?.last_updated)/1000},t);
      this.position(ok, this.track, true);
    }
    if (this.liveCard) this.liveCard.hass = hass;
  }
  note(text,error=false) {
    this.status.textContent = text;
    this.status.classList.toggle("error",error);
  }
  current() {
    this.to.value = minute(Date.now());
    this.from.value = this.to.value.slice(0,10) + "T00:00";
    this.live();
  }
  async history(start,end,seq) {
    const ids=[this.entity,...this.keys];
    const chunks=[];
    // Ищем опорную точку до начала периода, даже если весь период GPS был недоступен.
    // Отметка до конца периода может прийти лишь при следующем опросе.
    const fetchEnd = end;
    for (let until=fetchEnd; until>start-10*day;) {
      const since=Math.max(until-day,until>start?start:start-10*day);
      const data=await this.ha.callWS({type:"history/history_during_period",
        start_time:new Date(since).toISOString(),end_time:new Date(until).toISOString(),
        entity_ids:ids,minimal_response:false,no_attributes:false,significant_changes_only:false,
        include_start_time_state:true});
      if (seq!==this.request) return;
      // HA подставляет состояние на границе запроса. Оно не является новой GPS-отметкой.
      const rows=(data[this.entity]||[]).filter(row=>row.lu*1000>since && row.lu*1000<=until);
      chunks.unshift({data,rows});
      until=since;
      if (since<=start && (rows.some(row=>row.lu*1000<=start && fix(row)) || !Object.keys(data).length)) break;
    }
    const track={}, fixes=[], t={};
    for (const {data,rows} of chunks) {
      const events=this.keys.flatMap((id,i)=>(data[id]||[]).map(r=>[r.lu,this.signals[i],r.s])).sort((a,b)=>a[0]-b[0]);
      let i=0;
      for (const row of rows) {
        // Обновления сигнализации одной посылки приходят с разницей в миллисекунды.
        while (i<events.length && events[i][0]<=row.lu+0.5) {
          const [,key,value]=events[i++];
          t[key]=value;
          if (!parked(t)) track.anchor=null;
        }
        if (row.lu*1000>=end) continue;
        const point=sample(track,row,t);
        if (row.lu*1000<start) continue;
        track.observed=true;
        if (!track.stopped) track.movingPossible=true;
        if (point && point.lu*1000>=start && point.lu!==fixes.at(-1)?.lu) fixes.push(point);
      }
    }
    return {track,fixes};
  }
  position(ok,track,live) {
    if (live && ok) {
      if (!this.liveCard) {
        this.liveCard = this.helpers.createCardElement(this.mapConfig);
        this.liveCard.hass=this.ha;
        this.area.replaceChildren(this.liveCard);
      }
      this.note("Текущее положение Audi · Время МСК");
      return;
    }
    this.liveCard=null;
    const last=track.last;
    if (!last) {
      this.area.replaceChildren();
      this.note("Нет подтверждённых координат "+this.car+".");
      return;
    }
    const stationary = track.stopped && (live || !track.movingPossible);
    const label = (stationary ? "На охране, движения не зафиксировано. " : "") + "Последняя достоверная точка: " + when(last);
    this.note(label);
    const map=this.area.firstElementChild;
    if (map?.dataset.fix===String(last.lu)) return;
    const pin=document.createElement("ha-icon");
    pin.setAttribute("icon","mdi:car");
    pin.style.cssText="display:grid;place-items:center;width:36px;height:36px;color:white;background:#1675d1;border:2px solid white;box-sizing:border-box;border-radius:50%;box-shadow:0 2px 6px #0004";
    const view=document.createElement("ha-map");
    if(this.embedded)view.themeMode="dark";
    view.dataset.fix=String(last.lu);
    view.entities=[];
    view.zoom=this.zoom;
    view.editableLocations=[{id:this.car.toLowerCase(),location:[last.lat,last.lon],element:pin,elementSize:[36,36],title:this.car+" · "+when(last),locationEditable:false}];
    this.area.replaceChildren(view);
  }
  async live() {
    const seq = ++this.request;
    this.showingLive = true;
    this.submit.disabled = false;
    this.waitHass=!this.ha;
    if (this.waitHass) return;
    this.fetching=true;
    this.note("Проверяю координаты "+this.car+"…");
    this.area.replaceChildren();
    this.liveCard=null;
    try {
      this.helpers = await window.loadCardHelpers();
      this.mapConfig = {type:"map", entities:[{entity:this.entity}], default_zoom:this.zoom, theme_mode:this.embedded?"dark":"auto"};
      if (!customElements.get("ha-map")) this.helpers.createCardElement(this.mapConfig);
      await customElements.whenDefined("ha-map");
      if (seq!==this.request) return;
      const now=Date.now();
      const result=await this.history(now,now,seq);
      if (seq!==this.request) return;
      this.track=result.track;
      this.fetching=false;
      this.signature=null;
      this.hass=this.ha;
    } catch {
      if (seq === this.request) {
        this.fetching=false;
        this.note("Не удалось проверить GPS. Нажмите «Сейчас», чтобы повторить.",true);
      }
    }
  }
  async route() {
    const start = instant(this.from.value);
    const end = Math.min(instant(this.to.value)+60000, Date.now());
    if ((end-start)>31*day) {
      this.note("Выберите период не длиннее 31 дня.",true);
      return;
    }
    if (!Number.isFinite(start+end) || start >= end) {
      this.note("Проверьте период: начало должно быть до конца и не в будущем (МСК).",true);
      return;
    }
    const seq = ++this.request;
    this.showingLive = false;
    this.submit.disabled = true;
    this.liveCard = null;
    this.area.replaceChildren();
    this.note("Загружаю историю "+this.car+"…");
    try {
      const paths = [], points = [];
      let prev, segment;
      const result=await this.history(start,end,seq);
      if (seq!==this.request) return;
      for (let i=result.fixes.length-1;i>=0;i--) {
        const {lat,lon,lu}=result.fixes[i];
        if (!prev || prev.lu-lu>300) {
          segment = {points:[], name:this.car, color:"#1675d1", fullDatetime:true};
          paths.push(segment);
        } else if (lat===prev.lat && lon===prev.lon) {
          prev.lu=lu;
          continue;
        }
        prev = {lat,lon,lu};
        const point=[lat,lon];
        points.push(point);
        segment.points.push({point,timestamp:new Date(lu*1000)});
      }
      if (!points.length && result.track.observed && result.track.last) {
        this.position(null,result.track,false);
        return;
      }
      if (!points.length) {
        this.note("Нет GPS-отметок за выбранное время. Измените период или нажмите «Сейчас».");
        return;
      }
      for (const path of paths) {
        path.points.reverse();
        if (path.points.length>2) path.gradualOpacity=0.55;
      }
      const map = document.createElement("ha-map");
      if (!map.fitBounds) throw Error("map unavailable");
      if(this.embedded)map.themeMode="dark";
      map.entities = [];
      map.zoom = this.zoom;
      map.paths = paths.reverse();
      this.area.replaceChildren(map);
      map.fitBounds(points,{zoom:this.zoom,pad:0.14});
      const moving = paths.some(p=>p.points.length>1);
      const note = moving ? "Маршрут "+this.car+" · МСК" : "Без зафиксированного движения · МСК";
      this.note(note + (paths.length>1 ? " · Есть перерывы в данных" : ""));
    } catch {
      if (seq === this.request) this.note("Не удалось показать маршрут. Попробуйте ещё раз.",true);
    } finally {
      if (seq === this.request) this.submit.disabled = false;
    }
  }
  getCardSize() { return 9; }
}
if (!customElements.get("q5l-audi-route-map")) customElements.define("q5l-audi-route-map",AudiRouteMap);
