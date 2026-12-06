import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously,signInWithEmailAndPassword,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,setDoc,addDoc,updateDoc,onSnapshot,query,where,orderBy,limit} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";

export const auth=getAuth(initializeApp(firebaseConfig));
export const db=getFirestore(auth.app);
export {onAuthStateChanged,signInAnonymously,signInWithEmailAndPassword,signOut,collection,doc,getDoc,setDoc,addDoc,updateDoc,onSnapshot,query,where,orderBy,limit};

export const DEFAULT_MENU={open:true,fee:20,items:[
  {id:'a',name:'वेज बर्गर',price:80,on:true},
  {id:'b',name:'पनीर रोल',price:70,on:true},
  {id:'c',name:'कोल्ड कॉफ़ी',price:60,on:true}]};
export const ST={new:'नया ऑर्डर',accepted:'बन रहा है',ready:'पिकअप के लिए तैयार',picked:'रास्ते में',delivered:'डिलीवर हो गया',rejected:'दुकान ने मना किया',cancelled:'आपने रद्द किया'};
export const FLOW=['new','accepted','ready','picked','delivered'];
export const money=n=>'₹'+(Number(n)||0);
export const timeAgo=ts=>{const s=Math.max(0,(Date.now()-ts)/1000);if(s<60)return 'अभी';if(s<3600)return Math.floor(s/60)+' मिनट पहले';if(s<86400)return Math.floor(s/3600)+' घंटे पहले';return new Date(ts).toLocaleDateString('hi-IN')};

export function h(t,p,...k){
  const e=document.createElement(t);
  for(const a in (p||{})){
    if(a==='on'){for(const x in p.on)e.addEventListener(x,p.on[x])}
    else if(a==='cls')e.className=p[a];
    else e[a]=p[a];
  }
  k.flat().forEach(c=>{if(c==null||c===false||c===true)return;e.append(c.nodeType?c:document.createTextNode(String(c)))});
  return e;
}

export function initTheme(){
  let t=null;try{t=localStorage.getItem('theme')}catch(err){}
  if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  document.documentElement.dataset.theme=t;
}
export function themeToggle(){
  return h('button',{cls:'btn ghost icon',title:'थीम बदलें',on:{click:()=>{
    const n=document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=n;
    try{localStorage.setItem('theme',n)}catch(err){}
  }}},'🌓');
}
export function header(title,sub,right=[]){
  return h('div',{cls:'top'},
    h('div',{},h('div',{cls:'ttl'},title),sub?h('div',{cls:'mu sm'},sub):null),
    h('div',{cls:'row g8'},...right,themeToggle()));
}
export function tabs(items,active,pick){
  return h('div',{cls:'tabs'},items.map(([k,t,n])=>h('button',{cls:'tab'+(k===active?' on':''),on:{click:()=>pick(k)}},t,n?h('span',{cls:'cnt'},String(n)):null)));
}
export function badge(s){return h('span',{cls:'badge s-'+s},ST[s]||s)}
export function steps(s){const i=FLOW.indexOf(s);return h('div',{cls:'steps'},FLOW.map((k,j)=>h('i',{cls:j<=i?'d':''})))}
export const digits=p=>String(p||'').replace(/\D/g,'');
export function contactRow(o){
  return h('div',{cls:'row g8 wrap',style:'margin-top:4px'},
    h('a',{cls:'btn sm ghost',href:'tel:+91'+digits(o.phone)},'📞 कॉल'),
    h('a',{cls:'btn sm ghost',href:'https://wa.me/91'+digits(o.phone),target:'_blank',rel:'noopener'},'💬 WhatsApp'),
    h('a',{cls:'btn sm ghost',href:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(o.address),target:'_blank',rel:'noopener'},'🗺️ मैप'));
}
export function toast(msg){const t=h('div',{cls:'toast'},msg);document.body.append(t);setTimeout(()=>t.remove(),2600)}
export function sheet(title,body){
  const bg=h('div',{cls:'sheetbg',on:{click:e=>{if(e.target===bg)bg.remove()}}},
    h('div',{cls:'sheet'},h('div',{cls:'row'},h('h3',{},title),h('button',{cls:'btn ghost icon',on:{click:()=>bg.remove()}},'✕')),body));
  document.body.append(bg);
  return bg;
}
export async function safe(p,msg){
  try{return await p}catch(err){console.error(err);toast((msg||'नहीं हो पाया')+' ('+(err.code||err.message)+')');return null}
}
let actx=null;
export function beep(){try{actx=actx||new AudioContext();const o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.frequency.value=880;g.gain.value=.2;o.start();o.stop(actx.currentTime+.35)}catch(err){}}
export function notify(title,body){try{if('Notification' in window&&Notification.permission==='granted')new Notification(title,{body})}catch(err){}}
export function setCount(base,n){document.title=n?'('+n+') '+base:base}

// रेस्टोरेंट/डिलीवरी पेज के लिए लॉगिन + भूमिका की जाँच
export function staffGate(role,title,render){
  const v=document.getElementById('v');
  onAuthStateChanged(auth,async u=>{
    if(!u||u.isAnonymous){
      const em=h('input',{type:'email',placeholder:'ईमेल',autocomplete:'username'});
      const pw=h('input',{type:'password',placeholder:'पासवर्ड',autocomplete:'current-password'});
      const go=()=>safe(signInWithEmailAndPassword(auth,em.value.trim(),pw.value),'लॉगिन नहीं हुआ');
      v.replaceChildren(h('div',{cls:'login'},h('h1',{},title),h('div',{cls:'card'},em,pw,
        h('button',{cls:'btn full',style:'margin-top:12px',on:{click:go}},'लॉगिन'))));
      return;
    }
    const s=await getDoc(doc(db,'staff',u.uid)).catch(()=>null);
    if(!s||!s.exists()||s.data().role!==role){
      v.replaceChildren(h('div',{cls:'login'},h('h1',{},title),h('div',{cls:'card'},
        'इस खाते को यह पेज चलाने की अनुमति नहीं है।',
        h('button',{cls:'btn ghost',style:'margin-top:12px',on:{click:()=>signOut(auth)}},'लॉगआउट'))));
      return;
    }
    v.replaceChildren();
    render(u,v);
  });
}
