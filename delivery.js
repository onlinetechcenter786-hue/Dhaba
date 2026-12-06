import {db,staffGate,doc,collection,updateDoc,onSnapshot,query,orderBy,limit,h,orderCard,safe} from "./common.js";
staffGate('delivery','🛵 डिलीवरी पैनल',(u,v)=>{
  let orders=[];const nameKey='agentName';let nm='';try{nm=localStorage.getItem(nameKey)||''}catch(e){}
  const inp=h('input',{placeholder:'आपका नाम',value:nm});
  const upd=(id,d)=>safe(updateDoc(doc(db,'orders',id),d));
  function draw(){if(document.activeElement===inp)return;const out=[h('h1',{},'🛵 डिलीवरी पैनल'),inp,h('h2',{},'पिकअप के लिए तैयार')];
    const r=orders.filter(o=>o.status==='ready');if(!r.length)out.push(h('div',{cls:'mu'},'अभी कोई ऑर्डर नहीं'));
    r.forEach(o=>out.push(orderCard(o,[h('button',{on:{click:()=>{const n=inp.value.trim()||'डिलीवरी पार्टनर';try{localStorage.setItem(nameKey,n)}catch(e){}upd(o.id,{status:'picked',agent:n,agentUid:u.uid})}}},'मैं लूँगा')])));
    out.push(h('h2',{},'मेरे रास्ते वाले ऑर्डर'));
    orders.filter(o=>o.status==='picked'&&o.agentUid===u.uid).forEach(o=>out.push(orderCard(o,[h('button',{cls:'g',on:{click:()=>upd(o.id,{status:'delivered'})}},'डिलीवर हो गया'),h('a',{href:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(o.address),target:'_blank',rel:'noopener'},h('button',{cls:'s'},'🗺️ मैप'))])));
    const dn=orders.filter(o=>o.status==='delivered'&&o.agentUid===u.uid&&new Date(o.ts).toDateString()===new Date().toDateString());
    out.push(h('h2',{},'आज की डिलीवरी'),h('div',{cls:'card'},dn.length+' ऑर्डर पूरे'),h('button',{cls:'s',on:{click:()=>import('./common.js').then(m=>m.auth.signOut())}},'लॉगआउट'));v.replaceChildren(...out)}
  onSnapshot(query(collection(db,'orders'),orderBy('ts','desc'),limit(60)),s=>{orders=s.docs.map(d=>({id:d.id,...d.data()}));draw()});
});
