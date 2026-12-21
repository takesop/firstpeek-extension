import {states,resolveState} from './states.js'
let timer,frame=0
export function toolbar(state,unread=false){
 clearInterval(timer)
 const type=states[resolveState(state)][2]
 const icon=name=>chrome.action.setIcon({path:{16:name+'16.png',32:name+'32.png'}})
 if(type!=='busy')return icon(type==='attention'?'attention':unread?'success':'base')
 const tick=()=>icon('ring'+(frame++%12)+'-')
 let left=180
 timer=setInterval(()=>{if(--left)tick();else{clearInterval(timer);icon('base')}},100)
 return tick()
}
