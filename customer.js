import {auth,db,signInAnonymously,doc,collection,addDoc,onSnapshot,DEFAULT_MENU,FLOW,ST,h,safe} from "./common.js";
const v=document.getElementById('v');let menu=DEFAULT_MENU,cart={},form={n:'',p:'',a:''},mine=null,uid=null,unsub=null;
function track(id){unsub&&unsub();unsub=onSnapshot(doc(db,'orders',id),s=>{mine=s.exists()?{id:s.id,...s.data()}:null;draw()})}
const items=()=>menu.filter(m=>m.on&&cart[m.id]).map(m=>({name:m.name,qty:cart[m.id],price:m.price}));
function draw(force){if(!force&&document.activeElement?.tagName==='INPUT')return;
  const it=items(),tot=it.reduce((a,i)=>a+i.qty*i.price,0),f=(k,ph,t)=>h('input',{placeholder:ph,value:form[k],type:t||'text',on:{input:e=>form[k]=e.target.value}});
  const out=[h('h1',{},'🍽️ आज का मेन्यू')];
  menu.filter(m=>m.on).forEach(m=>out.push(h('div',{cls:'card row'},h('div',{},h('b',{},m.name),h('div',{cls:'mu'},'₹'+m.price)),h('div',{cls:'q'},h('button',{cls:'s',on:{click:()=>{cart[m.id]=Math.max(0,(cart[m.id]||0)-1);draw(1)}}},'−'),h('b',{},cart[m.id]||0),h('button',{on:{click:()=>{cart[m.id]=(cart[m.id]||0)+1;draw(1)}}},'+')))));
  out.push(h('div',{cls:'card'},f('n','आपका नाम'),f('p','फ़ोन नंबर','tel'),f('a','डिलीवरी का पता'),h('button',{style:'width:100%;margin-top:12px',disabled:!tot,on:{click:place}},'ऑर्डर करें · ₹'+tot)));
  if(mine){const i=FLOW.indexOf(mine.status);out.push(h('h2',{},'आपका ऑर्डर'),h('div',{cls:'card'},h('b',{},ST[mine.status]||mine.status),h('div',{cls:'steps'},FLOW.map((s,k)=>h('i',{cls:k<=i?'d':''}))),h('div',{cls:'mu'},mine.items.map(i=>i.qty+' × '+i.name).join(', ')+' · ₹'+mine.total),mine.agent?h('div',{cls:'mu'},'🛵 '+mine.agent):''))}
  v.replaceChildren(...out)}
async function place(){const it=items();if(!form.n.trim()||!form.p.trim()||!form.a.trim())return alert('नाम, फ़ोन और पता भरें');
  await safe((async()=>{const r=await addDoc(collection(db,'orders'),{ownerUid:uid,status:'new',items:it,total:it.reduce((a,i)=>a+i.qty*i.price,0),name:form.n.trim(),phone:form.p.trim(),address:form.a.trim(),ts:Date.now()});try{localStorage.setItem('myOrder',r.id)}catch(e){}cart={};track(r.id);draw(1)})())}
try{uid=(await signInAnonymously(auth)).user.uid}catch(e){v.textContent='कनेक्ट नहीं हो पाया। Firebase में Anonymous लॉगिन चालू करें।';throw e}
onSnapshot(doc(db,'menu','main'),s=>{const d=s.exists()&&s.data().items;menu=d&&d.length?d:DEFAULT_MENU;draw()},()=>draw());
try{const id=localStorage.getItem('myOrder');id&&track(id)}catch(e){}
draw(1);
