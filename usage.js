(function(root){
  'use strict';
  // Fixed 30-minute sessions shared across tabs; refreshes do not create visits.
  function createTracker({storage, send, uuid, now=Date.now}) {
    let memory=null;
    const pending=new Set(), done=new Set();
    function session(){
      let value=memory;
      try { value=JSON.parse(storage.getItem('g2b-usage-session')) || value; } catch {}
      if(!value || !Number.isFinite(value.until) || value.until<=now() || value.until>now()+1800000 || !/^[0-9a-f-]{36}$/i.test(value.id)) {
        value={id:uuid(),until:now()+1800000};
        try { storage.setItem('g2b-usage-session',JSON.stringify(value)); } catch {}
        done.clear();
      }
      memory=value;return value.id;
    }
    async function record(noticeId=''){
      const id=session(), key=id+':'+noticeId;
      if(done.has(key)||pending.has(key))return;
      pending.add(key);
      try { await send(id,noticeId);done.add(key); } catch {} finally {pending.delete(key);}
    }
    return {visit:()=>record(),view:async id=>{if(!id)return;await record();await record(id);}};
  }
  if(typeof module==='object'&&module.exports){module.exports={createTracker};return;}
  const client=root.g2bMemberClient;
  if(!client || !root.crypto?.randomUUID)return;
  let storage;try{storage=root.localStorage;}catch{storage={getItem(){},setItem(){}};}
  const tracker=createTracker({storage,uuid:()=>crypto.randomUUID(),send:async(session_id,notice_id)=>{
    const {error}=await client.rpc('record_usage',{session_id,notice_id});if(error)throw error;
  }});
  function visit(){if(document.visibilityState==='visible')tracker.visit();}
  document.addEventListener('visibilitychange',visit);visit();
  document.addEventListener('toggle',event=>{
    const card=event.target;
    if(card.matches?.('details.notice-card[open]'))tracker.view(card.dataset.noticeId);
  },true);
})(typeof window==='undefined'?globalThis:window);
