(function(root){
  'use strict';
  // Fixed 30-minute sessions shared across tabs; refreshes do not create visits.
  const campaignSources = new Set(['blog', 'telegram', 'linkedin', 'kmong', 'reddit', 'instagram', 'naver', 'google', 'kakao', 'email', 'x', 'youtube']);
  const storedSources = new Set([...campaignSources, 'direct', 'gumroad', 'other']);
  const sessionKey = 'g2b-usage-session';
  const sessionDuration = 30 * 60 * 1000;
  const referralHosts = [
    ['blog.naver.com', 'blog'], ['tistory.com', 'blog'],
    ['t.me', 'telegram'], ['telegram.me', 'telegram'], ['telegram.org', 'telegram'],
    ['linkedin.com', 'linkedin'], ['lnkd.in', 'linkedin'], ['kmong.com', 'kmong'],
    ['reddit.com', 'reddit'], ['redd.it', 'reddit'], ['instagram.com', 'instagram'],
    ['naver.com', 'naver'], ['kakao.com', 'kakao'], ['daum.net', 'kakao'],
    ['gumroad.com', 'gumroad'],
    ['x.com', 'x'], ['twitter.com', 'x'], ['t.co', 'x'],
    ['youtube.com', 'youtube'], ['youtu.be', 'youtube'], ['m.youtube.com', 'youtube'],
  ];

  function getUtmSource(search, referrer, origin) {
    const params = new URLSearchParams(search);
    const tag = params.get('src')?.trim() || params.get('utm_source')?.trim();
    if(tag) {
      if(tag.length > 32) return 'other';
      const source = tag.toLowerCase();
      return campaignSources.has(source) ? source : 'other';
    }
    if(!referrer) return 'direct';
    try {
      const url = new URL(referrer);
      if(!['http:', 'https:'].includes(url.protocol)) return 'other';
      if(url.origin === origin) return 'direct';
      const host = url.hostname;
      if(/(^|\.)google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(host)) return 'google';
      for(const [domain, source] of referralHosts) {
        if(host === domain || host.endsWith('.' + domain)) return source;
      }
    } catch {}
    return 'other';
  }

  function readSession(storage, now, fallback=null) {
    let value = fallback;
    try { value = JSON.parse(storage?.getItem(sessionKey)) || value; } catch {}
    if(!value || !Number.isFinite(value.until) || value.until <= now ||
       value.until > now + sessionDuration || !/^[0-9a-f-]{36}$/i.test(value.id)) return null;
    return value;
  }

  function sessionSource(session) {
    return storedSources.has(session.utmSource) ? session.utmSource : session.utmSource ? 'other' : 'direct';
  }

  function readSessionSource(storage, now=Date.now()) {
    const session = readSession(storage, now);
    return session ? sessionSource(session) : null;
  }

  function excluded(storage, browser) {
    if(browser?.webdriver || /playwright|headless|webdriver/i.test(browser?.userAgent || ''))return true;
    try { return storage?.getItem('g2b-usage-excluded') === '1'; } catch { return false; }
  }

  function createTracker({storage,browser, send, sendVisit=send, sendSignupClick, uuid, now=Date.now, utmSource='direct'}) {
    let memory=null;
    const pending=new Set(), done=new Set();
    function session(){
      const time=now();
      let value=readSession(storage,time,memory);
      if(!value) {
        value={id:uuid(),until:time+sessionDuration,utmSource:sessionSource({utmSource})};
        try { storage.setItem(sessionKey,JSON.stringify(value)); } catch {}
        done.clear();
      }
      memory=value;return value;
    }
    async function record(event='', dispatch=sendVisit){
      if(excluded(storage,browser))return;
      const value=session(), {id}=value, key=id+':'+event;
      if(done.has(key)||pending.has(key))return;
      pending.add(key);
      try { await dispatch(id,event,sessionSource(value));done.add(key); } catch {} finally {pending.delete(key);}
    }
    return {
      visit:()=>record(),
      view:async id=>{if(!id)return;await record();await record(id,send);},
      signupClick:()=>record('@signup-click',sendSignupClick),
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={createTracker,getUtmSource,readSessionSource};return;}
  let storage;try{storage=root.localStorage;}catch{}
  root.UsageAttribution={readSessionSource:()=>readSessionSource(storage)};
  const client=root.g2bMemberClient;
  if(!client || !root.crypto?.randomUUID)return;
  async function send(rpc, args){
    // The recording RPCs also check auth.uid() in the same transaction.
    const session=await client.auth.getSession();
    if(session.error)throw session.error;
    if(session.data.session){
      const admin=await client.rpc('is_usage_admin');
      if(admin.error)throw admin.error;
      if(admin.data===true)return;
    }
    if(excluded(storage,root.navigator))return;
    const {error}=await client.rpc(rpc,args);if(error)throw error;
  }
  const tracker=createTracker({
    storage,browser:root.navigator,uuid:()=>crypto.randomUUID(),
    utmSource:getUtmSource(root.location.search,document.referrer,root.location.origin),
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
