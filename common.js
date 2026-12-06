import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInAnonymously,signInWithEmailAndPassword,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,setDoc,addDoc,updateDoc,onSnapshot,query,orderBy,limit} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";
export const auth=getAuth(initializeApp(firebaseConfig)),db=getFirestore(auth.app);
export {onAuthStateChanged,signInAnonymously,collection,doc,setDoc,addDoc,updateDoc,onSnapshot,query,orderBy,limit};
export const DEFAULT_MENU=[{id:'a',name:'वेज बर्गर',price:80,on:true},{id:'b',name:'पनीर रोल',price:70,on:true},{id:'c',name:'कोल्ड कॉफ़ी',price:60,on:true}];
export const ST={new:'नया ऑर्डर',accepted:'तैयार हो रहा है',ready:'पिकअप के लिए तैयार',picked:'रास्ते में है',delivered:'डिलीवर हो गया',rejected:'रद्द'};
export const FLOW=['new','accepted','ready','picked','delivered'];
export function h(t,p,...k){const e=document.createElement(t);for(const a in p||{}){if(a==='on')for(const x in p.on)e.addEventListener(x,p.on[x]);else if(a==='cls')e.className=p[a];else e[a]=p[a]}k.flat().forEach(c=>e.append(c&&c.nodeType?c:document.createTextNode(c??'')));return e}
export function orderCard(o,btns){return h('div',{cls:'card'},h('div',{cls:'row'},h('b',{},'#'+o.id.slice(-4).toUpperCase()+' · ₹'+o.total),h('span',{cls:'tag'},ST[o.status]||o.status)),h('div',{},o.items.map(i=>i.qty+' × '+i.name).join(', ')),h('div',{cls:'mu'},o.name+' · '+o.phone),h('div',{cls:'mu'},'📍 '+o.address),btns&&btns.length?h('div',{cls:'acts'},btns):'')}
export async function safe(p){try{await p}catch(e){console.error(e);alert('नहीं हो पाया: '+(e.code||e.message))}}
// रेस्टोरेंट/डिलीवरी पेज के लिए लॉगिन + भूमिका की जाँच
export function staffGate(role,title,render){
  const v=document.getElementById('v');
  onAuthStateChanged(auth,async u=>{
    if(!u||u.isAnonymous){const em=h('input',{type:'email',placeholder:'ईमेल'}),pw=h('input',{type:'password',placeholder:'पासवर्ड'});
      v.replaceChildren(h('h1',{},title),h('div',{cls:'card'},em,pw,h('div',{cls:'acts'},h('button',{on:{click:()=>safe(import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js").then(m=>m.signInWithEmailAndPassword(auth,em.value.trim(),pw.value)))}},'लॉगिन'))));return}
    const s=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js").then(m=>m.getDoc(doc(db,'staff',u.uid))).catch(()=>null);
    if(!s||!s.exists()||s.data().role!==role){v.replaceChildren(h('h1',{},title),h('div',{cls:'card'},'इस खाते को यह पेज चलाने की अनुमति नहीं है।',h('div',{cls:'acts'},h('button',{cls:'s',on:{click:()=>auth.signOut()}},'लॉगआउट'))));return}
    v.replaceChildren();render(u,v)})}
