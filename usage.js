(function(root){
  'use strict';
  // Fixed 30-minute sessions shared across tabs; refreshes do not create visits.
  const campaignSources = new Set(['linkedin', 'naver', 'instagram', 'reddit', 'kmong', 'direct', 'gumroad', 'other']);

  function getUtmSource(search) {
    const source = new URLSearchParams(search).get('utm_source')?.trim().toLowerCase();
    return !source ? 'direct' : campaignSources.has(source) ? source : 'other';
  }

  function createTracker({storage, send, sendVisit=send, sendSignupClick, uuid, now=Date.now, utmSource='direct'}) {
    let memory=null;
    const pending=new Set(), done=new Set();
    function session(){
      let value=memory;
      try { value=JSON.parse(storage.getItem('g2b-usage-session')) || value; } catch {}
      if(!value || !Number.isFinite(value.until) || value.until<=now() || value.until>now()+1800000 || !/^[0-9a-f-]{36}$/i.test(value.id)) {
        value={id:uuid(),until:now()+1800000,utmSource};
        try { storage.setItem('g2b-usage-session',JSON.stringify(value)); } catch {}
        done.clear();
      }
      memory=value;return value;
    }
    async function record(event='', dispatch=sendVisit){
      const {id, utmSource: source}=session(), key=id+':'+event;
      if(done.has(key)||pending.has(key))return;
      pending.add(key);
      try { await dispatch(id,event,source || 'direct');done.add(key); } catch {} finally {pending.delete(key);}
    }
    return {
      visit:()=>record(),
      view:async id=>{if(!id)return;await record();await record(id,send);},
      signupClick:()=>record('@signup-click',sendSignupClick),
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={createTracker,getUtmSource};return;}
  const client=root.g2bMemberClient;
  if(!client || !root.crypto?.randomUUID)return;
  let storage;try{storage=root.localStorage;}catch{storage={getItem(){},setItem(){}};}
  async function send(rpc, args){
    const {error}=await client.rpc(rpc,args);if(error)throw error;
  }
  const tracker=createTracker({
    storage,uuid:()=>crypto.randomUUID(),
    utmSource:getUtmSource(root.location.search),
    send:(session_id,notice_id)=>send('record_usage',{session_id,notice_id}),
    sendVisit:async(session_id,_,utm_source)=>{
      try {
        await send('record_usage_visit',{session_id,utm_source});
      } catch (error) {
        if(error?.code!=='PGRST202')throw error;
        await send('record_usage',{session_id,notice_id:''});
      }
    },
    sendSignupClick:session_id=>send('record_signup_click',{session_id}),
  });
  function visit(){if(document.visibilityState==='visible')tracker.visit();}
  document.addEventListener('visibilitychange',visit);visit();
  document.addEventListener('toggle',event=>{
    const card=event.target;
    if(card.matches?.('details.notice-card[open]'))tracker.view(card.dataset.noticeId);
  },true);
  function recordSignupClick(event){
    if((event.type==='click' || event.button===1) && event.target.closest?.('[data-signup-cta]')){
      tracker.signupClick();
    }
  }
  document.addEventListener('click',recordSignupClick);
  document.addEventListener('auxclick',recordSignupClick);
})(typeof window==='undefined'?globalThis:window);
