;(async()=>{
  const send=m=>chrome.runtime.sendMessage(m).catch(()=>null)
  const visible=()=>document.visibilityState==='visible'
  let current
  function challenge(){
    return [...document.querySelectorAll('h1,h2,[role=dialog],[role=alert]')].some(el=>
      el.checkVisibility()&&/verify (?:that )?you are human|complete (?:the )?(captcha|security check)|подтвердите.{0,24}человек|пройдите проверку/i.test(el.innerText))
  }
  function assess(data,http){
    if(http===429)return {phase:'limit',http}
    if(http===401)return {phase:'login',http}
    const link=data?.payload?.downloadUrl??data?.payload?.download_url
    if(http!==200||typeof link!=='string'){
      const phase=/captcha|turnstile|challenge.required|verify you are human|verification.required/i.test(JSON.stringify(data))?
        'challenge':http===403?'denied':[400,422].includes(http)?'invalid':http===200?'missing':'other'
      return {phase,http}
    }
    const u=URL.parse(link)
    const bad={phase:'unexpected',http}
    if(!u||u.protocol!=='https:'||u.username||u.password||u.hash||u.port||
      !/^(?:demos-[a-z0-9-]+-faceit-cdn\.)?s3\.[a-z0-9-]+\.backblazeb2\.com$/.test(u.hostname)||
      !u.pathname.endsWith('/cs2/'+current.room+'-1-1.dem.zst'))return bad
    const params=new URLSearchParams()
    for(const [key,value] of u.searchParams)params.set(key.toLowerCase(),value)
    const ttl=Number(params.get('x-amz-expires'))
    const date=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(params.get('x-amz-date'))
    if(!params.get('x-amz-signature')||!Number.isInteger(ttl)||ttl<1||ttl>3600||!date)return bad
    const [,y,m,d,h,min,s]=date
    const remaining=ttl+Math.floor((Date.UTC(+y,m-1,+d,+h,+min,+s)-Date.now())/1000)
    if(remaining<1||remaining>ttl+60)return {phase:'expired_link',http}
    return {phase:'signed',http,ttl,remaining,...(current.transfer?{link}:{})}
  }
  async function run(){
    if(challenge())return {phase:'challenge'}
    if(!await send('stillActive'))return {phase:'changed'}
    if(!visible())return null
    // Browser-managed same-origin session. Never access challenge credentials,
    // override verification, follow redirects, or retry a refused request.
    const r=await fetch('/api/download/v2/demos/download-url',{
      method:'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',
      redirect:'manual',signal:AbortSignal.timeout(20000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify({resourceUrl:current.resourceUrl})
    })
    if(r.type==='opaqueredirect')return {phase:'redirect'}
    if(r.headers.get('cf-mitigated')==='challenge'||challenge())return {phase:'challenge',http:r.status}
    const data=await r.json().catch(()=>null)
    return assess(data,r.status)
  }
  const issue=async()=>{
    const result=await run().catch(()=>({phase:'network'}))
    return result?send(result):'deferred'
  }
  let timer,idle=false,running=false,claimed=false,stopped=false,remaining=240
  async function tick(){
    if(running||stopped||!visible()||!remaining)return
    running=true
    let delay=0
    try{
      if(!claimed){
        claimed=await send('claim')==='batch'
        if(!claimed){stopped=true;return}
      }
      if(!visible())return
      remaining--
      const job=await send('next')
      if(job==='idle'){idle=true;return}
      if(!job){stopped=true;return}
      if(job.wait){delay=job.wait;return}
      current=job
      if(!visible()){delay=45000;return}
      const result=await issue()
      if(result==='deferred'){delay=45000;return}
      if(result!=='accepted'){stopped=true;return}
      delay=5000
    }finally{
      running=false
      if(delay&&visible())timer=setTimeout(tick,delay)
    }
  }
  function resume(){
    clearTimeout(timer)
    if(visible()){
      if(idle){claimed=false;idle=false}
      void tick()
    }
  }
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pageshow',resume)
  resume()
})()
