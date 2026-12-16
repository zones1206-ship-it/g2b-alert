(function(){
  'use strict';
  const menu=document.getElementById('membershipMenu');
  if(!menu)return;
  const settings=document.getElementById('membershipSettings');
  const client=supabase.createClient(MEMBERSHIP_CONFIG.url,MEMBERSHIP_CONFIG.publishableKey,{
    auth:{flowType:'pkce',detectSessionInUrl:false},
    global:{fetch:(input,options)=>window.fetch(input,String(input).endsWith('/rpc/record_signup_click')
      ? {...options,keepalive:true} : options)},
  });
  window.g2bMemberClient=client;
  let user=null,admin=false,revision=0;
  function maskedEmail(email){
    if(typeof email!=='string' || !/^[^@\s]+@[^@\s]+$/.test(email))return '—';
    const [local,domain]=email.split('@');
    return Array.from(local).slice(0,2).join('')+'***@'+domain;
  }
  function linkedProviders(providers,en){
    const names=[
      ['google',en?'Google':'구글'], ['kakao',en?'Kakao':'카카오'],
      ['custom:naver',en?'Naver':'네이버'], ['email',en?'Email':'이메일'],
    ];
    const linked=new Set(Array.isArray(providers)?providers:[]);
    return names.filter(([id])=>linked.has(id)).map(([,name])=>name).join(' · ') || '—';
  }
  function render(){
    const en=document.documentElement.lang==='en';
    if(settings){
      settings.hidden=!user;
      document.getElementById('accountEmail').textContent=user?maskedEmail(user.email):'';
      document.getElementById('accountProviders').textContent=user?linkedProviders(user.app_metadata?.providers,en):'';
    }
    menu.replaceChildren();
    function link(text,url){const a=document.createElement('a');a.textContent=text;a.href=url;a.className='logout-link';menu.append(a);}
    if(user){
      if(admin)link(en?'Usage statistics':'방문·조회 통계','admin/');
      const button=document.createElement('button');button.type='button';button.className='logout-link';button.textContent=en?'Log out':'로그아웃';
      button.onclick=async()=>{button.disabled=true;try{const {error}=await client.auth.signOut();if(error)throw error;location.replace(new URL('membership/?mode=signin',location.href).href);}catch{button.textContent=en?'Retry logout':'로그아웃 재시도';button.disabled=false;}};
      menu.append(button);
    }else{
      link(en?'Sign up / Log in':'회원가입 / 로그인','membership/?mode=signup');
      menu.lastElementChild.dataset.signupCta='';
    }
  }
  client.auth.onAuthStateChange((_event,session)=>{const current=++revision;admin=false;if(!session || user?.id!==session.user?.id){user=null;render();}if(!session)return;setTimeout(async()=>{try{const {data,error}=await client.auth.getUser();if(current!==revision)return;user=error?null:data?.user;render();if(user){const result=await client.rpc('is_usage_admin');if(current!==revision)return;admin=!result.error&&result.data===true;render();}}catch{if(current===revision){user=null;admin=false;render();}}},0);});
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  render();
})();
