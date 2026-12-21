import {toolbar} from './toolbar.js'
import {app,site} from './config.js'
const store=chrome.storage.local
const locked=store.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
const pending=new Map()
// Counts only. Never store signed download URLs.
let received=0,lastRequest=0
let serial=Promise.resolve()
function use(fn,reply){
 const p=serial.then(()=>locked).then(fn)
 serial=p.catch(()=>{})
 p.then(reply,async()=>{await status({state:'offline'});reply(null)})
 return true
}
async function api(op,data={}){
 const key=(await store.get('key')).key
 if(!key&&op!=='pair')return {state:'disconnected'}
 const r=await fetch(app+'/api/extension',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
 headers:{'Content-Type':'application/json',...(op==='pair'?{}:{Authorization:'Bearer '+key})},
 body:JSON.stringify({op,batch:true,...data}),signal:AbortSignal.timeout(op==='status'?10000:60000)})
 if(r.status===401){await store.remove('key');return {state:'disconnected'}}
 if(!r.ok)throw Error()
 return r.json()
}
async function status(data){
 const state=data.phase||data.state
 if(typeof state!=='string')throw Error()
 const now=Date.now(),save={state,at:now,detail:data.detail||''}
 if(data.nick)save.nick=data.nick
 if(state==='disconnected')save.nick=''
 if(state==='accepted')save.last=now
 await store.set(save)
 await toolbar(state,state==="done")
 return {state}
}
chrome.runtime.onMessageExternal.addListener((m,s,reply)=>{
 if(s.origin!==app||s.frameId!==0)return
 if(m?.op==='probe')return use(async()=>({installed:true,version:chrome.runtime.getManifest().version,linked:!!(await store.get('key')).key}),reply)
 if(m?.op!=='pair'||!/^[a-f0-9]{64}$/.test(m.ticket))return
 return use(async()=>{
  const r=await api('pair',{ticket:m.ticket})
  if(!/^[a-f0-9]{64}$/.test(r.key))throw Error()
  pending.clear()
  await store.clear()
  await store.set({key:r.key})
  return status({state:'ready'})
 },reply)
})
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(s.id!==chrome.runtime.id)return
 if(s.url===chrome.runtime.getURL('panel.html'))return use(async()=>{
  const snap=await store.get(['state','at','last','nick','detail'])
  if(m==='open'){
   const setup=!snap.state||['disconnected','unlinked'].includes(snap.state)
   await chrome.tabs.create({url:['login','challenge','resume','ready'].includes(snap.state)?site:app+'/app/matches'+(setup?'?settings=faceit':'')})
  }
  if(m==='status'&&snap.state&&snap.state!=='disconnected'){
   const r=await api('status')
   const state=r.state==='resume'&&Date.now()-lastRequest<1800?'collecting':r.phase||r.state
   if(state!==snap.state || (r.nick&&r.nick!==snap.nick)){
    await status({...r,phase:state})
   }
   if(state==='done')await toolbar('done')
   const {map,elapsed,current,total}=r
   return {state,nick:state==='disconnected'?'':r.nick||snap.nick,map,elapsed,current,total,detail:r.detail,remaining:r.remaining,received}
  }
  if(snap.state==='done')await toolbar('done')
  return snap.state?snap:{state:"disconnected"}
 },reply)
 if(s.origin!==site||s.frameId!==0||!s.documentId||!s.tab)return
 return use(async()=>{
  const id=s.documentId
  if(m==='claim'){
   if(pending.size>16)pending.clear()
   received=0
   lastRequest=Date.now()
   await status({state:'checking'})
   const r=await api('visit')
   await status(r)
   return r.state==='ready'?'batch':null
  }
  if(m==='next'){
   lastRequest=Date.now()
   const r=await api('next')
   await status(r)
   if(r.phase==='handed')return 'idle'
   if(r.state==='busy'||r.state==='queued')return {wait:3000}
   if(r.state==='capacity')return {wait:60000}
   if(['done','idle'].includes(r.state))return 'idle'
   if(r.state!=='issue')return
   pending.set(id,{token:r.token,expires:Date.now()+40000})
   return r.target
  }
  const item=pending.get(id)
  if(!item||Date.now()>=item.expires)return
  if(m==='stillActive')return true
  pending.delete(id)
  const token=item.token
  const r=m?.phase==='signed'&&m.http===200&&typeof m.link==='string'&&m.link.length<=8192?
     await api('submit',{token,link:m.link}):await api('failure',{token,reason:m?.phase})
  if(r.state==='accepted'){received++;lastRequest=Date.now()}
  await status(r)
  return r.state==='accepted'?'accepted':null
 },reply)
})
chrome.tabs.onRemoved.addListener(()=>{for(const [id,x] of pending)if(x.expires<Date.now())pending.delete(id)})
