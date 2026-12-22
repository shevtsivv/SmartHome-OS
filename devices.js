const original=[...rooms]
let prefs={dark:matchMedia('(prefers-color-scheme: dark)').matches,names:original,devices:[],links:{}}
try{Object.assign(prefs,JSON.parse(localStorage.smart03||'{}'))}catch{}
const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const localBridge=location.origin==='http://127.0.0.1:8765'
let entities={},stamp='',error='',busy=false
const slots={network:'MikroTik · стан мережі',cpu:'MikroTik · CPU',battery:'Deye · заряд',solar:'Deye · генерація',load:'Deye · навантаження',camera:'Камера · кадр'}
function apply(){
  document.body.classList.toggle('dark',prefs.dark)
  themeBtn.textContent=prefs.dark?'☀ Світла':'☾ Темна'
  prefs.names.forEach((n,i)=>rooms[i]=n)
  try{localStorage.smart03=JSON.stringify(prefs)}catch{}
  render()
}
function theme(){prefs.dark=!prefs.dark;apply()}
function show(name,html){
 panelTitle.textContent=name
 content.innerHTML=html
 if(!modal.open)modal.showModal()
}
function settings(){
 show('Кімнати й пристрої',`<form id="editor"><p>Назви восьми зон на моделі</p>${rooms.map((r,i)=>`<label>${1+Math.floor(i/4)} пов. · ${i%4+1}<input required maxlength="20" value="${escapeText(r)}"></label>`).join('')}<button class="blue">Зберегти</button></form>
 <h3>Мої пристрої · демо</h3>${prefs.devices.map((d,i)=>`<div class="row"><label style="flex:1">${escapeText(rooms[d.room])} · ${escapeText(d.name)}<input type="checkbox" ${d.on?'checked':''} onchange="prefs.devices[${i}].on=this.checked;apply()"></label><button aria-label="Видалити" onclick="prefs.devices.splice(${i},1);apply();settings()">×</button></div>`).join('')}
 <form id="addDevice"><input id="deviceName" maxlength="32" placeholder="Назва пристрою" required><select id="roomChoice">${rooms.map((n,i)=>`<option value="${i}">${escapeText(n)}</option>`).join('')}</select><button class="blue">Додати</button></form>`)
 editor.onsubmit=e=>{
   e.preventDefault()
   const names=[...editor.querySelectorAll('input')].map(el=>el.value.trim())
   if(names.some(n=>!n)||new Set(names.map(n=>n.toLowerCase())).size!==8)return alert('Вкажіть різні непорожні назви')
   prefs.names=names;apply();settings()
 }
 addDevice.onsubmit=e=>{
   e.preventDefault()
   if(!deviceName.value.trim())return
   prefs.devices.push({room:+roomChoice.value,name:deviceName.value.trim(),on:false})
   apply();settings()
 }
}
function reading(key){
 const v=entities[prefs.links[key]]
 return v?escapeText(v.join(' ')):'—'
}
function monitor(){
 show('Home Assistant',localBridge?`<p id="status"></p><button class="blue" onclick="refresh()">Оновити</button><div id="values"></div><h3>Джерела показників</h3>${Object.entries(slots).map(([key,name])=>`<p>${name}<select data-slot="${key}" onchange="prefs.links[this.dataset.slot]=this.value;apply();updateReadings()"></select></p>`).join('')}`:'<p>Моніторинг доступний через локальний сервер із ZIP-архіву. Налаштуйте HA_URL і HA_TOKEN за README та запустіть python3 server.py.</p><p>Сценарії й перемикачі залишаються демонстраційними.</p>')
 if(localBridge){updateReadings();refresh()}
}
function updateReadings(){
 const status=document.querySelector('#status')
 if(!status)return
 status.textContent=error||(busy?'Оновлення…':stamp?'Лише читання · '+stamp:'Очікування даних')
 document.querySelectorAll('[data-slot]').forEach(el=>{
   const key=el.dataset.slot
   const ids=Object.keys(entities).filter(id=>id.startsWith('camera.')===(key==='camera')).sort()
   if(!ids.length||el===document.activeElement)return
   el.replaceChildren(new Option('Оберіть джерело',''),...ids.map(id=>new Option(id,id)))
   el.value=prefs.links[key]||''
 })
 const camera=prefs.links.camera
 values.innerHTML=Object.entries(slots).filter(([k])=>k!=='camera').map(([k,n])=>`<p class="row">${n}<strong>${reading(k)}</strong></p>`).join('')+
 (entities[camera]&&/^camera\.[a-z0-9_]+$/.test(camera)?`<img style="width:100%;border-radius:16px" src="/bridge/${camera}?t=${Date.now()}" alt="Кадр недоступний">`:'')
}
async function refresh(){
 if(busy||!localBridge)return
 busy=true;error='';updateReadings()
 try{
  const res=await fetch('/bridge/states',{cache:'no-store'})
  if(!res.ok)throw Error()
  entities=await res.json();stamp=new Date().toLocaleTimeString('uk-UA')
 }catch{entities={};error='Дані недоступні. Перевірте адресу, токен і з’єднання.'}
 finally{busy=false;updateReadings()}
}
setInterval(()=>{if(modal.open&&document.querySelector('#status')&&!document.hidden)refresh()},15000)
apply()
