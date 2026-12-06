import {db,staffGate,doc,collection,setDoc,updateDoc,onSnapshot,query,orderBy,limit,DEFAULT_MENU,h,orderCard,safe} from "./common.js";
function beep(){try{const c=new AudioContext(),o=c.createOscillator();o.connect(c.destination);o.frequency.value=880;o.start();setTimeout(()=>{o.stop();c.close()},450)}catch(e){}}
staffGate('restaurant','🍳 रेस्टोरेंट पैनल',(u,v)=>{
  let orders=[],menu=DEFAULT_MENU,first=true;const set=(id,s)=>safe(updateDoc(doc(db,'orders',id),{status:s}));
  const save=()=>safe(setDoc(doc(db,'menu','main'),{items:menu}));
  function draw(){if(document.activeElement?.tagName==='INPUT')return;const out=[h('h1',{},'🍳 रेस्टोरेंट पैनल'),h('h2',{},'नए और चालू ऑर्डर')];
    const a=orders.filter(o=>['new','accepted'].includes(o.status));if(!a.length)out.push(h('div',{cls:'mu'},'अभी कोई ऑर्डर नहीं'));
    a.forEach(o=>out.push(orderCard(o,o.status==='new'?[h('button',{cls:'g',on:{click:()=>set(o.id,'accepted')}},'स्वीकार'),h('button',{cls:'s',on:{click:()=>set(o.id,'rejected')}},'मना')]:[h('button',{on:{click:()=>set(o.id,'ready')}},'तैयार है')])));
    const dn=orders.filter(o=>o.status==='delivered'&&new Date(o.ts).toDateString()===new Date().toDateString());
    out.push(h('h2',{},'आज की बिक्री'),h('div',{cls:'card'},dn.length+' ऑर्डर · ₹'+dn.reduce((s,o)=>s+o.total,0)),h('h2',{},'मेन्यू बदलें'));
    menu.forEach(m=>out.push(h('div',{cls:'card'},h('input',{value:m.name,on:{change:e=>{m.name=e.target.value;save()}}}),h('div',{cls:'row'},h('input',{type:'number',value:m.price,on:{change:e=>{m.price=+e.target.value||0;save()}}}),h('button',{cls:m.on?'g':'s',style:'margin-top:8px;white-space:nowrap',on:{click:()=>{m.on=!m.on;save();draw()}}},m.on?'उपलब्ध':'बंद')))));
    out.push(h('button',{cls:'s',on:{click:()=>import('./common.js').then(m=>m.auth.signOut())}},'लॉगआउट'));v.replaceChildren(...out)}
  onSnapshot(doc(db,'menu','main'),s=>{const d=s.exists()&&s.data().items;menu=d&&d.length?d:DEFAULT_MENU;draw()});
  onSnapshot(query(collection(db,'orders'),orderBy('ts','desc'),limit(60)),s=>{if(!first&&s.docChanges().some(c=>c.type==='added'))beep();first=false;orders=s.docs.map(d=>({id:d.id,...d.data()}));draw()});
});
