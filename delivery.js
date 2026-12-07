import {db,auth,staffGate,signOut,doc,updateDoc,setDoc,onSnapshot,collection,query,orderBy,limit,h,money,timeAgo,badge,header,safe,toast,beep,notify,setCount,contactRow,initTheme} from "./common.js";
initTheme();
const oid=o=>o.id.slice(-4).toUpperCase();
const empty=t=>h('div',{cls:'empty'},t);
const stat=(l,val)=>h('div',{cls:'stat'},h('div',{cls:'mu sm'},l),h('b',{},String(val)));
const toggle=(on,f)=>h('button',{cls:'switch'+(on?' on':''),on:{click:f}},h('i'));
const ring=n=>{beep();if(n>1)setTimeout(()=>ring(n-1),900)};

staffGate('delivery','🛵 डिलीवरी पैनल',(u,v)=>{
  let orders=[],online=false,first=true,name='',pending=null;const seen=new Set();
  try{name=localStorage.getItem('agentName')||''}catch(e){}
  const agentRef=doc(db,'agents',u.uid);
  const upd=(id,d)=>safe(updateDoc(doc(db,'orders',id),d),'अपडेट नहीं हुआ');
  const saveAgent=p=>safe(setDoc(agentRef,{name:name||'डिलीवरी पार्टनर',updated:Date.now(),...p},{merge:true}),'सेव नहीं हुआ');
  const goOnline=on=>{
    if(on&&!name.trim())return toast('पहले ऊपर अपना नाम लिखें');
    try{if(on&&'Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}
    saveAgent({online:on});
  };
  const nameInp=h('input',{placeholder:'आपका नाम',value:name,on:{change:e=>{name=e.target.value.trim();try{localStorage.setItem('agentName',name)}catch(x){}if(online)saveAgent({})}}});
  const claim=o=>{
    if(!online)return toast('पहले ऑनलाइन हों');
    if(!name.trim())return toast('ऊपर अपना नाम लिखें');
    upd(o.id,{status:'picked',agent:name.trim(),agentUid:u.uid});
  };
  const card=(o,acts)=>h('div',{cls:'card'},
    h('div',{cls:'row'},h('b',{},'#'+oid(o)+' · '+money(o.total)),badge(o.status)),
    h('div',{cls:'sm'},o.items.map(i=>i.qty+' × '+i.name).join(', ')),
    o.note?h('div',{cls:'note'},'📝 '+o.note):null,
    h('div',{cls:'sm'},'📍 '+o.address),
    h('div',{cls:'mu sm'},o.name+' · '+o.phone+' · डिलीवरी फ़ीस '+money(o.fee)+' · '+timeAgo(o.ts)),
    contactRow(o),acts?h('div',{cls:'row g8 wrap'},...acts):null);

  function draw(){
    const ae=document.activeElement;if(ae&&v.contains(ae)&&ae.tagName==='INPUT')return;
    const ready=orders.filter(o=>o.status==='ready').sort((a,b)=>a.ts-b.ts);
    const mine=orders.filter(o=>o.status==='picked'&&o.agentUid===u.uid);
    const today=new Date().toDateString();
    const done=orders.filter(o=>o.status==='delivered'&&o.agentUid===u.uid&&new Date(o.ts).toDateString()===today);
    const fees=done.reduce((s,o)=>s+(Number(o.fee)||0),0);
    setCount('Dhaba डिलीवरी',ready.length);
    const out=[header('🛵 डिलीवरी',online?'🟢 ऑनलाइन, ऑर्डर ले सकते हैं':'⚪ ऑफ़लाइन',[h('button',{cls:'btn ghost sm',on:{click:()=>signOut(auth)}},'लॉगआउट')])];
    if(pending)out.push(h('div',{cls:'alert'},h('div',{cls:'row'},h('b',{},'🛵 '+pending),h('button',{cls:'btn sm ok',on:{click:()=>{pending=null;draw()}}},'देखा'))));
    out.push(h('div',{cls:'card'},h('div',{cls:'row'},h('b',{},'मैं ऑनलाइन हूँ'),toggle(online,()=>goOnline(!online))),nameInp));
    out.push(h('h2',{},'🍳 पिकअप के लिए तैयार ('+ready.length+')'));
    if(!ready.length)out.push(empty('अभी कोई ऑर्डर तैयार नहीं'));
    ready.forEach(o=>out.push(card(o,[h('button',{cls:'btn sm ok',disabled:!online,on:{click:()=>claim(o)}},'मैं लूँगा')])));
    out.push(h('h2',{},'🛵 मेरे रास्ते पर ('+mine.length+')'));
    if(!mine.length)out.push(empty('अभी कोई ऑर्डर आपके पास नहीं'));
    mine.forEach(o=>out.push(card(o,[h('button',{cls:'btn sm ok',on:{click:()=>upd(o.id,{status:'delivered'})}},'डिलीवर हो गया ✓'),
      h('a',{cls:'btn sm ghost',href:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(o.address),target:'_blank',rel:'noopener'},'🗺️ रास्ता')])));
    out.push(h('h2',{},'💰 आज का हिसाब'));
    out.push(h('div',{cls:'stats'},stat('आज पूरे किए',done.length),stat('आज की फ़ीस',money(fees))));
    v.replaceChildren(...out);
  }
  onSnapshot(agentRef,s=>{const d=s.exists()?s.data():{};online=!!d.online;if(d.name&&!name){name=d.name;nameInp.value=name}draw()},()=>draw());
  onSnapshot(query(collection(db,'orders'),orderBy('ts','desc'),limit(200)),s=>{
    // अलर्ट सिर्फ़ तब जब कोई ऑर्डर पहली बार 'ready' बने (बार-बार नहीं)
    s.docs.forEach(d=>{const o=d.data();
      if(o.status==='ready'){if(!seen.has(d.id)){seen.add(d.id);if(!first&&online){ring(3);notify('नया पिकअप 🛵',o.address);pending='नया ऑर्डर पिकअप के लिए तैयार है: #'+oid({id:d.id})+' · '+o.address}}}
      else seen.delete(d.id)});
    first=false;orders=s.docs.map(d=>({id:d.id,...d.data()}));draw();
  });
});
