import {states,resolveState} from './states.js'
const el=id=>document.getElementById(id)
const bar=document.querySelector('progress')
let clock,interval=8000
function render(data){
 clearInterval(clock)
 const id=resolveState(data?.state??'offline')
 const [title,hint,type,button]=states[id]
 const busy=type==='busy'
 const paused=id==='challenge'||id==='login'
 document.querySelector('main').classList.toggle('paused',paused)
 el('support').hidden=!paused
 el('spinner').hidden=true
 el('account').hidden=!data?.nick
 el('nick').textContent=data?.nick||''
 el('icon').hidden=busy
 if(!busy)el('icon').src=type+'.svg'
 el('state').textContent=title
 el('detail').textContent=data?.detail||hint
 el('count').textContent=''
 bar.hidden=!busy
 interval=id==='downloading'||id==='loading'?1500:8000
 const map=typeof data?.map==='string'?data.map:''
 if(map)el('detail').textContent=map+' · FACEIT'
 if(id==='downloading'&&data.total>0&&data.current>=0&&data.current<data.total){
  bar.max=data.total
  bar.value=data.current
  const mb=n=>Math.floor(n/1000000)
  el('detail').textContent=(map?map+' · ':'')+mb(data.current)+' из '+Math.ceil(data.total/1000000)+' МБ'
  el('count').textContent=Math.floor(data.current*100/data.total)+'%'
 }else bar.removeAttribute('value')
 if((id==='roster'||id==='analyzing')&&Number.isSafeInteger(data.elapsed)&&data.elapsed>=0){
  const start=performance.now()
  const update=()=>{
   const secs=data.elapsed+Math.floor((performance.now()-start)/1000)
   el('count').textContent=[Math.floor(secs/60),secs%60].map(v=>String(v).padStart(2,'0')).join(':')
  }
  update()
  clock=setInterval(update,1000)
 }
 if(id==='collecting'||id==='handed'||id==='resume'){
  interval=1000
  if(id==='collecting'&&data.remaining>0){
   const count=data.received||0
   bar.max=count+data.remaining
   bar.value=count
   el('count').textContent=count+' из '+bar.max
  }
  if(id==='handed'&&data.total>0){
   el('state').textContent='Загружаем демо'
   el('count').textContent=Math.floor(data.current/1000000)+' МБ'
  }else if(id==='handed'&&data.received>0)el('state').textContent='Ссылки получены · '+data.received
 }
 el('open').textContent=button||'Открыть Firstpeek'
 el('open').disabled=false
}
let revision=0,timer
async function refresh(){
 const version=++revision
 // Keep the last rendered state while the worker refreshes.
 let timeout
 const data=await Promise.race([
  chrome.runtime.sendMessage('status').catch(()=>null),
  new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),12000)})
 ])
 clearTimeout(timeout)
 if(version!==revision)return
 render(data)
 clearTimeout(timer)
 timer=setTimeout(refresh,interval)
}
chrome.storage.onChanged.addListener(changes=>{
 if(changes.state&&changes.state.newValue!=='offline')refresh()
})
el('open').onclick=()=>chrome.runtime.sendMessage('open')
refresh()
