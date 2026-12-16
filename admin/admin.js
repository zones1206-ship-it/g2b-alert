(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const client=supabase.createClient(MEMBERSHIP_CONFIG.url,MEMBERSHIP_CONFIG.publishableKey,{auth:{detectSessionInUrl:false}});
 let en=false,data=null,titles=new Map(),generation=0,state='loading',busy=false;
 let collectionSources=null, collectionState='idle', collectionGeneration=0, haveNoticeData=false;
 let memberData=null,memberError=false,memberActivity=null,activityError=false;
 let conversionData=null,conversionError=false;
 let sourceData=null,sourceError=false,sourceDays=30,sourceGeneration=0;
 const t=(ko,english)=>en?english:ko;
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function startDate(end,days){const d=new Date(end+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-days+1);return d.toISOString().slice(0,10);}
 function preset(days){$('to').value=today;$('from').value=startDate(today,days);}

 function renderAcquisition(){
  const locale=en?'en-US':'ko-KR';
  const count=new Intl.NumberFormat(locale), percent=new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1});
  const labels=[
   ['conversionHeading','가입 전환','Signup conversion'],['conversionStepHeading','단계','Step'],
   ['conversionCountHeading','횟수','Count'],['conversionRateHeading','방문 대비','Share of visits'],
   ['sourcesHeading','유입 경로','Traffic sources'],['sourceNameHeading','유입 경로','Source'],
   ['sourceVisitsHeading','방문','Visits'],['source7','7일','7 days'],['source30','30일','30 days']
  ];
  labels.forEach(([id,ko,english])=>$(id).textContent=t(ko,english));
  $('sourcePeriod').setAttribute('aria-label',t('유입 경로 조회 기간','Traffic sources date range'));
  for(const days of [7,30])$('source'+days).setAttribute('aria-pressed',String(days===sourceDays));

  $('conversionStatus').textContent=conversionError?t('가입 전환 통계를 불러오지 못했습니다.','Could not load signup conversion.')
   :conversionData?t(`최근 30일 · ${conversionData.from} ~ ${conversionData.to}`,`Last 30 days · ${conversionData.from} to ${conversionData.to}`)
    :t('가입 전환 통계를 불러오는 중…','Loading signup conversion…');
  $('conversionTable').hidden=!conversionData;
  $('conversionNote').hidden=!conversionData;
  $('conversionRows').replaceChildren();
  if(conversionData){
   const visits=Number(conversionData.visits??0);
   const steps=[['visits','방문','Visits'],['detailViews','상세 조회','Notice detail views'],
    ['signupClicks','가입 버튼 클릭','Signup button clicks'],['signupCompletions','가입 완료','Completed signups']];
   for(const [key,ko,english] of steps){
    const total=Number(conversionData[key]??0);
    const row=document.createElement('tr'),label=document.createElement('th');
    label.scope='row';label.textContent=t(ko,english);row.append(label);
    for(const text of [count.format(total),visits>0?percent.format(total/visits):'—']){
     const cell=document.createElement('td');cell.textContent=text;row.append(cell);
    }
    $('conversionRows').append(row);
   }
   $('conversionNote').textContent=t('각 횟수를 방문 수로 나눈 비율입니다. 한 방문에서 여러 공고를 열 수 있습니다. 가입 클릭·완료는 추적 적용 이후부터 집계합니다.','Rates divide each event count by visits. One visit can include multiple notice views. Signup events are counted from the start of tracking.');
  }

  $('sourcesStatus').textContent=sourceError?t('유입 통계를 불러오지 못했습니다. 기간 버튼을 눌러 다시 시도하세요.','Could not load traffic sources. Select a period to retry.')
   :sourceData?t(`${sourceData.from} ~ ${sourceData.to}`,`${sourceData.from} to ${sourceData.to}`)
    :t('유입 통계를 불러오는 중…','Loading traffic sources…');
  $('sourcesTable').hidden=!sourceData;
  $('sourcesNote').hidden=!sourceData;
  $('sourceRows').replaceChildren();
  if(!sourceData)return;
  const channelNames={linkedin:['링크드인','LinkedIn'],naver:['네이버','Naver'],instagram:['인스타그램','Instagram'],
   reddit:['레딧','Reddit'],kmong:['크몽','Kmong'],direct:['직접 접속','Direct'],gumroad:['검로드','Gumroad'],other:['기타','Other'],
   blog:['블로그','Blog'],telegram:['텔레그램','Telegram'],google:['구글','Google'],kakao:['카카오','Kakao'],email:['이메일','Email'],
   x:['X(트위터)','X (Twitter)'],youtube:['유튜브','YouTube']};
  const maximum=Math.max(1,...sourceData.rows.map(row=>Number(row.visits)));
  for(const {utm_source,visits} of sourceData.rows){
   const row=document.createElement('tr'),label=document.createElement('th'),barCell=document.createElement('td');
   label.scope='row';label.textContent=Object.hasOwn(channelNames,utm_source)?t(...channelNames[utm_source]):utm_source;
   barCell.className='source-bar-cell';barCell.setAttribute('aria-hidden','true');
   const track=document.createElement('span'),bar=document.createElement('span');
   track.className='source-bar';track.style.setProperty('--bar-width',`${Number(visits)/maximum*100}%`);
   track.append(bar);barCell.append(track);
   const value=document.createElement('td');value.textContent=count.format(Number(visits));
   row.append(label,barCell,value);$('sourceRows').append(row);
  }
  $('sourcesNote').textContent=t('유입 추적 적용 이후의 방문을 집계합니다.','Counts include visits from the start of source tracking.');
 }

 async function loadSources(days){
  if(state!=='ready')return;
  const turn=++sourceGeneration,to=data.today||today,from=startDate(to,days);
  sourceDays=days;sourceData=null;sourceError=false;renderAcquisition();
  try{
   const {data:rows,error}=await client.rpc('get_usage_sources',{from_date:from,to_date:to});
   if(turn!==sourceGeneration||state!=='ready')return;
   sourceError=!!error||!Array.isArray(rows);
   sourceData=sourceError?null:{rows,from,to};
  }catch{
   if(turn===sourceGeneration)sourceError=true;
  }
  if(turn===sourceGeneration&&state==='ready')renderAcquisition();
 }
 preset(30);
 function draw(){
  $('chart').replaceChildren();$('series').replaceChildren();
  const rows=data.series,max=Math.max(1,...rows.flatMap(r=>[Number(r.visits),Number(r.views)]));
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 960 260');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('방문과 공고 조회 추이. 아래 표에서 숫자를 확인할 수 있습니다.','Visits and notice views. Exact values are available in the table below.'));
  function element(tag,attrs,text){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;svg.append(e);return e;}
  for(let n=0;n<=4;n++){const y=210-n*42;element('line',{x1:44,y1:y,x2:944,y2:y,stroke:'#e0e7ef'});element('text',{x:34,y:y+4,'text-anchor':'end',fill:'#596d82','font-size':12},Math.ceil(max*n/4));}
  const slot=900/Math.max(1,rows.length),width=Math.min(18,slot*.35);
  rows.forEach((r,i)=>{const x=44+slot*(i+.5);[['visits','#315b87',-width],['views','#168778',1]].forEach(([key,color,offset])=>{const h=Number(r[key])/max*168;const rect=element('rect',{x:x+offset,y:210-h,width,height:h,fill:color,rx:1});const title=document.createElementNS(ns,'title');title.textContent=r.date+' '+(key==='visits'?t('방문','Visits'):t('공고 조회','Notice views'))+': '+r[key];rect.append(title);});if(i===0||i===rows.length-1||i%Math.max(1,Math.ceil(rows.length/8))===0)element('text',{x,y:233,'text-anchor':'middle',fill:'#596d82','font-size':12},data.bucket==='month'?r.date.slice(0,7):r.date.slice(5));const tr=document.createElement('tr');[r.date,Number(r.visits).toLocaleString(),Number(r.views).toLocaleString()].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});$('series').append(tr);});
  const legend=document.createElement('p');legend.className='legend';for(const [label,cls] of [[t('방문','Visits'),'visits'],[t('공고 조회','Notice views'),'views']]){const s=document.createElement('span');s.className=cls;s.textContent=label;legend.append(s);}$('chart').append(legend,svg);
 }
 function drawMembers(){
  $('memberChart').replaceChildren();$('memberSeries').replaceChildren();
  $('memberTrendTitle').textContent=t('가입·탈퇴 추이','Signups and withdrawals');
  $('memberSeriesSummary').textContent=t('기간별 가입·탈퇴 숫자 보기','View signup and withdrawal counts');
  [['memberDate','기간 시작일','Period starting'],['memberSignups','가입','Signups'],['memberWithdrawals','탈퇴','Withdrawals']].forEach(([id,ko,english])=>$(id).textContent=t(ko,english));
  $('memberTrendNote').textContent=activityError?t('가입·탈퇴 통계를 불러오지 못했습니다.','Could not load member activity.'):t('2026년 11월 30일부터 집계합니다. 관리자와 등록된 시험 계정은 제외하며, 그 이전 기록은 포함되지 않습니다.','Counting starts November 30, 2026. Administrators and excluded test accounts are omitted; earlier activity is not included.');
  if(!memberActivity)return;
  const rows=memberActivity.series,max=Math.max(1,...rows.flatMap(r=>[Number(r.signups),Number(r.withdrawals)])),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 960 260');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('가입과 탈퇴 추이. 정확한 수치는 아래 표에서 확인하세요.','Signup and withdrawal trends. Exact counts are in the table below.'));
  const element=(tag,attrs,text)=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;svg.append(e);return e;};
  for(let n=0;n<=4;n++){let y=210-n*42;element('line',{x1:44,y1:y,x2:944,y2:y,stroke:'#e0e7ef'});element('text',{x:34,y:y+4,'text-anchor':'end',fill:'#596d82','font-size':12},Math.ceil(max*n/4));}
  const slot=900/Math.max(1,rows.length),width=Math.min(18,slot*.35);
  rows.forEach((r,i)=>{const x=44+slot*(i+.5);[['signups','#168778',-width],['withdrawals','#b65746',1]].forEach(([key,color,offset])=>{const h=Number(r[key])/max*168,rect=element('rect',{x:x+offset,y:210-h,width,height:h,fill:color,rx:1});const title=document.createElementNS(ns,'title');title.textContent=r.date+' '+(key==='signups'?t('가입','Signups'):t('탈퇴','Withdrawals'))+': '+r[key];rect.append(title);});if(i===0||i===rows.length-1||i%Math.max(1,Math.ceil(rows.length/8))===0)element('text',{x,y:233,'text-anchor':'middle',fill:'#596d82','font-size':12},data.bucket==='month'?r.date.slice(0,7):r.date.slice(5));const tr=document.createElement('tr');[r.date,r.signups,r.withdrawals].forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.append(td);});$('memberSeries').append(tr);});
  const legend=document.createElement('p');legend.className='legend';for(const [label,color] of [[t('가입','Signups'),'#168778'],[t('탈퇴','Withdrawals'),'#b65746']]){const span=document.createElement('span');span.textContent='■ '+label;span.style.color=color;legend.append(span);}$('memberChart').append(legend,svg);
 }
 function renderCollection(){
  $('collectionHeading').textContent=t('수집처 보기','Collection sites');
  $('collectionSourceLabel').textContent=t('수집 기관·사이트','Source');
  $('collectionRegionLabel').textContent=t('국가·지역','Country or region');
  $('collectionCountLabel').textContent=t('게시 데이터','Published records');
  $('collectionTable').hidden=collectionState!=='ready';
  $('collectionRows').replaceChildren();
  if(collectionState==='loading'){
   $('collectionStatus').textContent=t('수집처를 불러오는 중…','Loading collection sites…');
  } else if(collectionState==='error'){
   $('collectionStatus').textContent=t('수집처를 불러오지 못했습니다. 목록을 닫고 다시 열어 주세요.','Could not load sites. Close and reopen this section to retry.');
  } else if(collectionState==='ready'){
   $('collectionStatus').textContent=t(`자동 수집에 등록된 ${collectionSources.length}곳입니다.`,`${collectionSources.length} sites configured for automatic collection.`);
   const counts=new Map();
   for(const notice of titles.values()){
    counts.set(notice.sourceCode,(counts.get(notice.sourceCode)||0)+1);
   }
   for(const source of collectionSources){
    const row=document.createElement('tr');
    const name=document.createElement('td');
    const link=document.createElement('a');
    link.href=source.url;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.textContent=t(source.name_ko,source.name_en);
    name.append(link);
    const region=document.createElement('td');
    region.textContent=t(source.region_ko,source.region_en);
    const count=document.createElement('td');
    count.textContent=haveNoticeData?(counts.get(source.code)||0).toLocaleString():'—';
    row.append(name,region,count);
    $('collectionRows').append(row);
   }
  } else {
   $('collectionStatus').textContent='';
  }
 }

 async function loadCollection(){
  if(!$('collectionSources').open || state!=='ready' || collectionState==='loading' || collectionState==='ready')return;
  const generation=++collectionGeneration;
  collectionState='loading';
  renderCollection();
  try{
   const result=await client.rpc('get_collection_sources');
   if(generation!==collectionGeneration)return;
   if(result.error||!Array.isArray(result.data))throw result.error;
   collectionSources=result.data;
   collectionState='ready';
  }catch{
   if(generation===collectionGeneration)collectionState='error';
  }
  if(generation===collectionGeneration)renderCollection();
 }

 function render(){
  document.documentElement.lang=en?'en':'ko';
  $('brand').textContent=t('장비 입찰 정보','Equipment tender information');document.title=t('관리자 대시보드 · 장비 입찰 정보','Admin dashboard · Equipment tender information');
  $('language').textContent=en?'한국어':'English';$('heading').textContent=t('관리자 대시보드','Administrator dashboard');
  $('rankingTitle').textContent=t('선택 기간 인기 공고','Top notices in selected range');$('refresh').textContent=busy?t('조회 중…','Loading…'):t('조회','Apply');
  $('noticeHeading').textContent=t('공고','Notice');$('todayHeading').textContent=t('오늘¹','Today¹');$('totalHeading').textContent=t('선택 기간','Selected range');
  [['groupLabel','집계 단위','Group by'],['startLabel','시작일','From'],['endLabel','종료일','To'],['trendTitle','방문·조회 추이','Visits & views over time'],['dataSummary','기간별 숫자 보기','View figures by period'],['dateHeading','기간 시작일','Period starting'],['visitsHeading','방문','Visits'],['viewsHeading','공고 조회','Notice views']].forEach(([id,ko,english])=>$(id).textContent=t(ko,english));
  [...$('bucket').options].forEach((o,i)=>o.textContent=t(['일별','주별','월별'][i],['Daily','Weekly','Monthly'][i]));
  $('login').textContent=t('로그인 화면으로','Go to login');$('login').hidden=state!=='denied';
  $('status').textContent=state==='loading'?t('관리자 권한 확인 중…','Checking administrator access…'):state==='denied'?t('관리자 계정으로 로그인해야 통계를 볼 수 있습니다.','Sign in with an administrator account to view statistics.'):state==='error'?t('통계를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.','Could not load statistics. Please reload this page.'):t('관리자 전용 · 한국 시간 기준','Administrators only · Korea Standard Time');
  $('stats').hidden=state!=='ready';if(state!=='ready'||!data)return;
  renderDevice();
  $('membersTitle').textContent=t('회원 현황','Member overview');
  $('membersNote').textContent=t('관리자 계정은 고객 집계에서 제외합니다. 시험 계정은 고객 수에 포함될 수 있습니다. 로그인 인원은 오늘 마지막으로 로그인한 서로 다른 계정 수입니다.','Administrator accounts are excluded from customer totals. Test accounts may be included. Today’s sign-ins count distinct accounts whose most recent sign-in was today.');
  [['memberEmail','이메일','Email'],['memberKind','구분','Type'],['memberCreated','가입일','Joined'],['memberLogin','최근 로그인','Last sign-in']].forEach(([id,ko,english])=>$(id).textContent=t(ko,english));
  $('memberMetrics').replaceChildren();$('memberRows').replaceChildren();
  $('memberStatus').textContent=memberError?t('회원 현황을 불러오지 못했습니다.','Could not load member data.'):memberData?'':t('회원 현황을 불러오는 중…','Loading member data…');
  if(memberData){
   [[t('일반 회원 계정','Member accounts'),memberData.customers],[t('오늘 가입','Joined today'),memberData.todaySignups],[t('오늘 로그인 인원','Signed in today'),memberData.todayLogins],[t('누적 탈퇴','Total withdrawals'),memberActivity?memberActivity.withdrawalsTotal:'—']].forEach(([label,value])=>{const div=document.createElement('div'),span=document.createElement('span'),strong=document.createElement('strong');div.className='metric';span.textContent=label;strong.textContent=value==='—'?value:Number(value).toLocaleString();div.append(span,strong);$('memberMetrics').append(div);});
   const format=value=>value?new Intl.DateTimeFormat(en?'en-US':'ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'—';
   for(const member of memberData.members){const tr=document.createElement('tr');[member.email||'—',member.isAdmin?t('관리자','Administrator'):t('일반 계정','Member'),format(member.createdAt),format(member.lastSignIn)].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});$('memberRows').append(tr);}
  }
  drawMembers();
  renderCollection();
  $('metrics').replaceChildren();
  [[t('오늘 방문','Visits today'),data.visitsToday],[t('누적 방문','Total visits'),data.visitsTotal],[t('오늘 공고 조회','Notice views today'),data.viewsToday],[t('누적 공고 조회','Total notice views'),data.viewsTotal]].forEach(([label,value])=>{
   const div=document.createElement('div');div.className='metric';const span=document.createElement('span'),strong=document.createElement('strong');span.textContent=label;strong.textContent=Number(value).toLocaleString(en?'en':'ko');div.append(span,strong);$('metrics').append(div);
  });
  $('period').textContent=t('집계 시작: ','Counting since: ')+(data.startedAt||'—')+t(' · 오늘: ',' · Today: ')+data.today;
  $('rangeSummary').textContent=t(`선택 기간 방문 ${data.periodVisits}회 / 공고 조회 ${data.periodViews}회`,`Selected range: ${data.periodVisits} visits / ${data.periodViews} notice views`);
  $('rangeNote').textContent=data.from+' ~ '+data.to+t(' · 주별은 월요일부터, 월별은 매월 1일부터 묶습니다. 선택 범위 안의 기록만 합산합니다. ¹ 오늘이 범위 밖이면 0입니다.',' · Weeks start on Monday, months on the first. Only activity within the selected range is included. ¹ Today is zero when outside the range.');
  $('definition').textContent=t('방문은 브라우저의 30분 세션당 1회, 공고 조회는 같은 세션에서 상세 내용을 처음 열 때 1회입니다. 관리자로 로그인한 상태에서는 방문·조회·가입 클릭을 집계하지 않습니다.','Each 30-minute browser session counts as one visit, and opening a notice for the first time in that session counts as one view. Activity while signed in as an administrator is excluded.');
  $('notices').replaceChildren();
  for(const item of data.notices){const tr=document.createElement('tr'),td=document.createElement('td'),a=document.createElement('a'),notice=titles.get(item.notice_id);a.href='../#n='+encodeURIComponent(item.notice_id);a.textContent=notice?(en?(notice.englishTitle||notice.originalTitle||notice.title):(notice.translatedTitle||notice.title)):item.notice_id;td.append(a);tr.append(td);for(const number of [item.today,item.total]){const cell=document.createElement('td');cell.textContent=Number(number).toLocaleString();tr.append(cell);}$('notices').append(tr);}
  if(!data.notices.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent=t('아직 공고 조회 기록이 없습니다.','No notice views recorded yet.');tr.append(td);$('notices').append(tr);}
  renderAcquisition();
  draw();
 }
 const deviceKey='g2b-usage-excluded';
 function renderDevice(failed=false){
  $('legacyNote').textContent=t('12/16 이전 기록엔 관리자 방문 일부 포함','Records before Dec 16 may include administrator visits.');
  let excluded=false;
  try{excluded=localStorage.getItem(deviceKey)==='1';}catch{failed=true;}
  $('excludeDevice').disabled=excluded;
  $('excludeDevice').textContent=excluded?t('이 기기 통계 제외 중','This browser is excluded'):t('이 기기 통계에서 빼기','Exclude this device');
  $('deviceStatus').textContent=failed?t('브라우저 저장 권한을 확인한 뒤 다시 시도하세요.','Allow browser storage and try again.')
   :excluded?t('로그아웃해도 이 브라우저의 방문·조회·가입 클릭은 집계하지 않습니다.','Visits, views and signup clicks stay excluded after sign-out.')
   :t('PC와 휴대폰에서 사용하는 브라우저마다 한 번씩 설정하세요.','Set once per browser on your computer and phone.');
 }
 $('excludeDevice').onclick=()=>{
  try{localStorage.setItem(deviceKey,'1');renderDevice(localStorage.getItem(deviceKey)!=='1');}
  catch{renderDevice(true);}
 };
 window.addEventListener('storage',event=>{if(event.key===deviceKey||event.key===null)renderDevice();});
 async function load(){
  const from=$('from').value,to=$('to').value,days=(Date.parse(to)-Date.parse(from))/86400000;
  if(!from||!to||!Number.isFinite(days)||days<0||days>366){$('rangeError').textContent=t('시작일과 종료일을 확인해 주세요. 한 번에 최대 1년 범위로 조회할 수 있습니다.','Choose a valid date range of up to one year.');return;}
  $('rangeError').textContent='';const turn=++generation;busy=true;if(!data)state='loading';render();$('refresh').disabled=true;
  try{
   const {data:auth,error:authError}=await client.auth.getUser();if(turn!==generation)return;
   if(authError||!auth.user){state='denied';return;}
   const result=await client.rpc('get_usage_dashboard',{from_date:from,to_date:to,bucket:$('bucket').value});if(turn!==generation)return;
   if(result.error){state=result.error.code==='42501'?'denied':'error';return;}
   data=result.data;state='ready';
   const [members,activity,conversion]=await Promise.all([
    client.rpc('get_member_dashboard'),
    client.rpc('get_member_activity',{from_date:from,to_date:to,bucket:$('bucket').value}),
    Promise.resolve(client.rpc('get_signup_conversion')).catch(()=>({error:true})),
    loadSources(sourceDays)
   ]);if(turn!==generation)return;
   memberError=!!members.error;memberData=members.error?null:members.data;
   activityError=!!activity.error;memberActivity=activity.error?null:activity.data;
   conversionError=!!conversion.error||!conversion.data;
   conversionData=conversionError?null:conversion.data;
   if(!haveNoticeData){
    client.rpc('get_member_notice_feed').then(feed=>{
     if(turn!==generation||feed.error||!Array.isArray(feed.data?.items))return;
     titles=new Map(feed.data.items.map(item=>[item.id,item]));
     haveNoticeData=true;
     render();
    }).catch(()=>{});
   }
  }catch{if(turn===generation)state='error';}finally{if(turn===generation){busy=false;$('refresh').disabled=false;render();}}
 }
 $('language').onclick=()=>{en=!en;render();};$('filters').onsubmit=e=>{e.preventDefault();load();};$('bucket').onchange=()=>{preset({day:30,week:90,month:365}[$('bucket').value]);load();};
 $('collectionSources').addEventListener('toggle',loadCollection);
 for(const days of [7,30])$('source'+days).onclick=()=>loadSources(days);
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){
  ++generation;
  ++collectionGeneration;
  ++sourceGeneration;
  data=null;
  memberData=null;memberError=false;memberActivity=null;activityError=false;
  conversionData=null;conversionError=false;sourceData=null;sourceError=false;
  $('conversionRows').replaceChildren();$('sourceRows').replaceChildren();
  busy=false;$('refresh').disabled=false;
  collectionSources=null;
  collectionState='idle';
  titles.clear();
  haveNoticeData=false;
  $('collectionSources').open=false;
  renderCollection();
  state='denied';
  render();
 }});
 load();
})();

