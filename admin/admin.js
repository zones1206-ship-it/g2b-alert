(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const client=supabase.createClient(MEMBERSHIP_CONFIG.url,MEMBERSHIP_CONFIG.publishableKey,{auth:{detectSessionInUrl:false}});
 let en=false,data=null,titles=new Map(),generation=0,state='loading';
 const t=(ko,english)=>en?english:ko;
 function render(){
  document.documentElement.lang=en?'en':'ko';
  $('language').textContent=en?'한국어':'English';$('heading').textContent=t('방문·조회 통계','Visits & notice views');
  $('rankingTitle').textContent=t('공고별 조회 수','Views by notice');$('refresh').textContent=t('새로고침','Refresh');
  $('noticeHeading').textContent=t('공고','Notice');$('todayHeading').textContent=t('오늘','Today');$('totalHeading').textContent=t('누적','Total');
  $('login').textContent=t('로그인 화면으로','Go to login');$('login').hidden=state!=='denied';
  $('status').textContent=state==='loading'?t('관리자 권한 확인 중…','Checking administrator access…'):state==='denied'?t('관리자 계정으로 로그인해야 통계를 볼 수 있습니다.','Sign in with an administrator account to view statistics.'):state==='error'?t('통계를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.','Could not load statistics. Please reload this page.'):t('관리자 전용 · 한국 시간 기준','Administrators only · Korea Standard Time');
  $('stats').hidden=state!=='ready';if(state!=='ready'||!data)return;
  $('metrics').replaceChildren();
  [[t('오늘 방문','Visits today'),data.visitsToday],[t('누적 방문','Total visits'),data.visitsTotal],[t('오늘 공고 조회','Notice views today'),data.viewsToday],[t('누적 공고 조회','Total notice views'),data.viewsTotal]].forEach(([label,value])=>{
   const div=document.createElement('div');div.className='metric';const span=document.createElement('span'),strong=document.createElement('strong');span.textContent=label;strong.textContent=Number(value).toLocaleString(en?'en':'ko');div.append(span,strong);$('metrics').append(div);
  });
  $('period').textContent=t('집계 시작: ','Counting since: ')+(data.startedAt||'—')+t(' · 오늘: ',' · Today: ')+data.today;
  $('definition').textContent=t('방문은 브라우저의 30분 세션당 1회, 공고 조회는 같은 세션에서 상세 내용을 처음 열 때 1회입니다. 로그인 여부와 관계없이 집계하며 실제 사람 수와는 다릅니다. 과거 접속은 소급 집계하지 않습니다.','One visit per 30-minute browser session; one view per notice opened in that session. Includes signed-in and anonymous visits, not unique people. Earlier activity is not backfilled.');
  $('notices').replaceChildren();
  for(const item of data.notices){const tr=document.createElement('tr'),td=document.createElement('td'),a=document.createElement('a'),notice=titles.get(item.notice_id);a.href='../#n='+encodeURIComponent(item.notice_id);a.textContent=notice?(en?(notice.englishTitle||notice.originalTitle||notice.title):(notice.translatedTitle||notice.title)):item.notice_id;td.append(a);tr.append(td);for(const number of [item.today,item.total]){const cell=document.createElement('td');cell.textContent=Number(number).toLocaleString();tr.append(cell);}$('notices').append(tr);}
  if(!data.notices.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent=t('아직 공고 조회 기록이 없습니다.','No notice views recorded yet.');tr.append(td);$('notices').append(tr);}
 }
 async function load(){
  const turn=++generation;data=null;state='loading';render();$('refresh').disabled=true;
  try{
   const {data:auth,error:authError}=await client.auth.getUser();if(turn!==generation)return;
   if(authError||!auth.user){state='denied';return;}
   const result=await client.rpc('get_usage_stats');if(turn!==generation)return;
   if(result.error){state=result.error.code==='42501'?'denied':'error';return;}
   data=result.data;state='ready';
  }catch{if(turn===generation)state='error';}finally{if(turn===generation){$('refresh').disabled=false;render();}}
 }
 $('language').onclick=()=>{en=!en;render();};$('refresh').onclick=load;
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){++generation;data=null;state='denied';render();}});
 fetch('../data/announcements.json').then(r=>r.json()).then(d=>{titles=new Map(d.items.map(i=>[i.id,i]));render();}).catch(()=>{});
 load();
})();
