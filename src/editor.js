import {binary,sensors,resolveConfig,idFor} from './config.js'

const style=`
:host{display:block;color:var(--primary-text-color);font:14px/1.45 var(--paper-font-body1_-_font-family,system-ui)}
*{box-sizing:border-box}
details{margin:0 0 10px;border:1px solid var(--divider-color,#8885);border-radius:14px;overflow:hidden}
summary{cursor:pointer;padding:14px;font-weight:600;background:var(--secondary-background-color,#8881)}
section{padding:12px 14px;display:grid;gap:12px;min-width:0}
[hidden]{display:none!important}label{display:grid;gap:4px;min-width:0}
label span{font-size:13px;font-weight:500}
input,select,button{font:inherit;color:inherit;width:100%;min-width:0;padding:10px;border:1px solid var(--divider-color,#8887);border-radius:9px;background:var(--card-background-color,#8881)}
input:focus,select:focus,button:focus-visible{outline:2px solid var(--primary-color,#168bd2);outline-offset:1px}
input:invalid{border-color:var(--error-color,#e74a57)}
p,small{margin:0;color:var(--secondary-text-color);font-size:12px}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer}
input[type=checkbox]{width:21px;height:21px;accent-color:var(--primary-color,#168bd2)}
.lights{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
button{cursor:pointer;font-size:13px}
button[aria-pressed=true]{border-color:var(--primary-color,#168bd2);box-shadow:inset 0 0 0 1px var(--primary-color,#168bd2)}
svg{display:block;margin:0 auto 6px;max-width:145px;border-radius:6px;background:#1a0b10}
output{color:var(--secondary-text-color);font-size:12px}
`
function lamp(i){
 const path=[
  'M0 0H30V11H14L11 9H0ZM3 3V6H27V3Z',
  'M0 0H30V11L27 7H3L0 11Z',
  'M0 0H30V11H17L14 7H27V3H3Z',
  'M0 7H27V0H30V11H14L11 10H0Z'
 ][i-1]
 return `<svg viewBox="0 0 148 47" aria-hidden="true"><g fill="#ff1930">
 <path d="M8 7L13 8L15 34L10 39ZM16 8L21 9L22 28L18 31ZM24 31L28 27H135L139 31Z"/>
 ${[28,63,98].map((x,n)=>`<g transform="translate(${x},${10+n})"><path fill-rule="evenodd" d="${path}"/>${i===2?'':'<path stroke="#821323" stroke-width=".8" d="M17 7l3 4m1-4 3 4m1-4 3 4"/>'}</g>`).join('')}</g></svg>`
}
const cameras=[[0,'Авто'],[1,'Спереди'],[2,'Сзади'],[3,'Сверху'],[5,'Салон']]
const views=[[1,'Шкалы'],[2,'Компакт'],[3,'Карта'],[4,'Диагностика'],[5,'Журнал']]
const limits={tank_capacity:[1,250],snow_after:[0,168],snow_deep_after:[1,720],'route_map.default_zoom':[1,20]}
const bools=new Set(['snow','show_tests','show_map','show_diagnostics','show_journal','journal.doors_only','use_cards'])
const field=(key,title,options,domain)=>{
 const numeric=limits[key],check=bools.has(key)
 const widget=options?`<select name="${key}">${options.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`:
  `<input name="${key}" type="${check?'checkbox':numeric?'number':'text'}" ${numeric?'min="'+numeric[0]+'" max="'+numeric[1]+'" step="1"':''}
  ${domain?'list="'+domain+'" pattern="'+(domain==='prefix'?'[a-z0-9_]+':domain+'[.][a-z0-9_]+')+'" autocapitalize="off" autocomplete="off" spellcheck="false"':''}>`
 return `<label class="${check?'row':''}"><span>${title}</span>${widget}</label>`
}
const group=(name,body,open=false)=>`<details ${open?'open':''}><summary>${name}</summary><section>${body}</section></details>`
const fields=(list,domain)=>Object.entries(list).map(([id,title])=>field('entities.'+id,title,null,domain)).join('')
const html=`<style>${style}</style>
${group('Автомобиль',field('name','Название')+field('prefix','Префикс сущностей',null,'prefix')+
 '<output></output><p>Введите общую часть имени без домена и завершающего подчёркивания. Отдельные датчики можно заменить ниже.</p>'+
 field('camera','Начальный ракурс',cameras)+field('initial_view','Приборная панель при открытии',views)+field('show_tests','Проверка сценариев в предпросмотре')+
 '<p>На панели нажмите на модель для демо или удерживайте её для проверки сценариев. Удержание приборки открывает диагностику. Повторите жест, чтобы вернуться. После перезагрузки применяются начальные настройки.</p>',true)}
${group('Задние фонари OLED','<div class="lights" role="group" aria-label="Световая подпись">'+[1,2,3,4].map(i=>'<button type="button" data-signature="'+i+'">'+lamp(i)+(i===4?'Dynamic':'Вариант '+i)+'</button>').join('')+'</div><p>Рисунок сохраняется в этой карточке. Команды автомобилю не отправляются.</p>',true)}
${group('Окружение и качество',
 field('season','Сезон',[['','По календарю'],[0,'Зима'],[1,'Весна'],[2,'Лето'],[3,'Осень']])+
 field('light','Освещение',[['','По солнцу'],[31,'День'],[1,'Закат'],[-22,'Ночь']])+
 field('snow','Накопление снега зимой')+field('snow_after','Тонкий слой после стоянки, ч')+field('snow_deep_after','Глубокий слой после стоянки, ч')+
 field('resolution','Предел плотности пикселей',[[1,'1×'],[1.5,'1,5×'],[2,'2×'],[3,'3×']]))}
${group('Топливо и приборы',field('fuel_percent','Уровень топлива, %',null,'sensor')+field('fuel_to_full','До полного бака, л',null,'sensor')+
 field('tank_capacity','Объём бака для расчёта, л')+'<p>Расчёт используется только при отсутствии показаний соответствующего датчика.</p>'+fields(sensors,'sensor'))}
${group('Двери, охрана и состояние',fields(binary,'binary_sensor'))}
${group('Карта, диагностика и журнал',
 field('show_map','Карта')+field('route_map.entity','GPS-трекер',null,'device_tracker')+
 field('route_map.default_zoom','Масштаб карты')+field('show_diagnostics','Диагностика')+
 field('use_cards','Использовать подключённые карточки диагностики')+
 field('show_journal','Журнал')+field('journal.doors_only','Только события дверей'))}
${['prefix','sensor','binary_sensor','device_tracker'].map(k=>'<datalist id="'+k+'"></datalist>').join('')}`
class Editor extends HTMLElement{
 constructor(){
  super()
  const root=this.attachShadow({mode:'open'})
  root.innerHTML=html
  root.addEventListener('change',e=>{
   const el=e.target
   if(!el.name||!el.reportValidity())return
   let v=el.type==='checkbox'?el.checked:el.value.trim()
   if(v==='')v=undefined
   else if(el.tagName==='SELECT'||limits[el.name])v=Number(v)
   this.commit(el.name,v)
  })
  for(const btn of root.querySelectorAll('button'))btn.onclick=()=>this.commit('oled',+btn.dataset.signature)
  root.addEventListener('focusin',e=>{
   const list=e.target.list
   if(!list||!this.ha)return
   const ids=Object.keys(this.ha.states)
   const values=list.id==='prefix'?[...new Set(ids.map(k=>/^binary_sensor\.(.+)_driver_door$/.exec(k)?.[1]).filter(Boolean))]:
    ids.filter(id=>id.startsWith(list.id+'.'))
   list.replaceChildren(...values.sort().map(v=>new Option(this.ha.states[v]?.attributes?.friendly_name||v,v)))
  })
 }
 setConfig(config){this.config=config;this.update()}
 set hass(hass){this.ha=hass;this.count()}
 count(){
  if(!this.config||!this.ha)return
  const keys=Object.values(resolveConfig(this.config).ids)
  this.shadowRoot.querySelector('output').textContent='Найдено датчиков '+keys.filter(k=>this.ha.states[k]).length+' из '+keys.length
 }
 update(){
  const cfg=this.config,o=resolveConfig(cfg)
  const root=this.shadowRoot
  for(const btn of root.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(+btn.dataset.signature===o.oled))
  for(const el of root.querySelectorAll('[name]')){
   const [key,sub]=el.name.split('.')
   const v=sub?cfg[key]?.[sub]:cfg[key]
   if(el.type==='checkbox')el.checked=v??!['show_tests','journal.doors_only'].includes(el.name)
   else if(el.tagName==='SELECT')el.value=o[key]??''
   else{
    el.value=v??''
    el.placeholder=key==='entities'?idFor(o.prefix,sub):({'route_map.entity':o.tracker,'route_map.default_zoom':15,snow_after:1,snow_deep_after:o.deepHours})[el.name]??o[key]??''
   }
   if(el.name==='use_cards')el.closest('label').hidden=!o.cards.length
   if(el.name==='snow_deep_after')el.min=o.lightHours+1
  }
  this.count()
 }
 commit(path,value){
  const cfg={...this.config},[key,sub]=path.split('.')
  const group=sub?(cfg[key]={...cfg[key]}):cfg
  if(value===undefined)delete group[sub||key]
  else group[sub||key]=value
  if(key==='snow_after'&&cfg.snow_deep_after<=value)cfg.snow_deep_after=value+1
  this.setConfig(cfg)
  this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:cfg},bubbles:true,composed:true}))
 }
}
if(!customElements.get('audi-q5l-editor'))customElements.define('audi-q5l-editor',Editor)
