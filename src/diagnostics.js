import {binary,sensors} from './config.js'
class Diagnostics extends HTMLElement{
 constructor(){
  super()
  this.attachShadow({mode:'open'}).innerHTML=`<style>
  :host{display:block;color:#f4f6fa;font:14px/1.35 system-ui}
  dl{margin:0;padding:8px 16px;display:grid;grid-template-columns:1fr auto;gap:0 12px}
  dt,dd{margin:0;padding:10px 0;border-bottom:1px solid #ffffff18}
  dd{font-weight:550;text-align:right;font-variant-numeric:tabular-nums}
  dt{color:#c6cdd6}p{padding:10px 16px}
  </style><dl></dl><p>Нет данных. Проверьте префикс и привязки датчиков.</p>`
 }
 setConfig(opts){this.config=opts}
 set hass(h){
  const o=this.config
  const rows=[]
  for(const [k,id] of Object.entries({...o.ids,fuel_percent:o.fuel_percent,fuel_to_full:o.fuel_to_full})){
   const state=h.states[id]
   if(!state)continue
   const label=binary[k]||sensors[k]?.split(',')[0]||(k==='fuel_percent'?'Топливо':'До полного бака')
   const value=h.formatEntityState?.(state)??state.state
   rows.push([label,value])
  }
  const key=JSON.stringify(rows)
  if(key===this.last)return
  this.last=key
  this.shadowRoot.querySelector('p').hidden=rows.length>0
  this.shadowRoot.querySelector('dl').replaceChildren(...rows.flatMap(row=>row.map((v,i)=>{
   const node=document.createElement(i?'dd':'dt')
   node.textContent=v
   return node
  })))
 }
}
if(!customElements.get('q5l-diagnostics'))customElements.define('q5l-diagnostics',Diagnostics)
