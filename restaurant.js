import {db,auth,staffGate,signOut,doc,collection,updateDoc,setDoc,onSnapshot,query,orderBy,limit,DEFAULT_MENU,h,money,timeAgo,badge,tabs,header,safe,toast,beep,notify,setCount,contactRow,initTheme} from "./common.js";

initTheme();
const ACTIVE=['new','accepted','ready'];
const oid=o=>o.id.slice(-4).toUpperCase();
const empty=t=>h('div',{cls:'empty'},t);
const stat=(l,val)=>h('div',{cls:'stat'},h('div',{cls:'mu sm'},l),h('b',{},String(val)));
const sumOf=a=>a.reduce((s,o)=>s+(Number(o.total)||0),0);
const toggle=(on,f)=>h('button',{cls:'switch'+(on?' on':''),on:{click:f}},h('i'));

staffGate('restaurant','🍳 रेस्टोरेंट पैनल',(u,v)=>{
  let orders=[],agents=[],menu={...DEFAULT_MENU,items:[...DEFAULT_MENU.items]},tab='orders',first=true;

  const save=()=>safe(setDoc(doc(db,'menu','main'),{open:menu.open,fee:menu.fee,items:menu.items}),'सेव नहीं हुआ');
  const setStatus=(o,s)=>safe(updateDoc(doc(db,'orders',o.id),{status:s}),'अपडेट नहीं हुआ');
  const askNotif=()=>{
    if(!('Notification' in window))return toast('इस ब्राउज़र में सूचना नहीं है');
    Notification.requestPermission().then(p=>toast(p==='granted'?'सूचना चालू हो गई':'सूचना की अनुमति नहीं मिली'));
  };

  function ocard(o){
    const acts=[];
    if(o.status==='new')acts.push(h('button',{cls:'btn sm ok',on:{click:()=>setStatus(o,'accepted')}},'स्वीकार करें'),h('button',{cls:'btn sm bad',on:{click:()=>setStatus(o,'rejected')}},'मना करें'));
    if(o.status==='accepted')acts.push(h('button',{cls:'btn sm ok',on:{click:()=>setStatus(o,'ready')}},'तैयार है ✓'));
    if(o.status==='ready')acts.push(h('span',{cls:'mu sm'},'एजेंट का इंतज़ार…'));
    return h('div',{cls:'card'+(o.status==='new'?' hot':'')},
      h('div',{cls:'row'},h('b',{},'#'+oid(o)+' · '+money(o.total)),badge(o.status)),
      h('div',{cls:'sm'},o.items.map(i=>i.qty+' × '+i.name).join(', ')),
      o.note?h('div',{cls:'note'},'📝 '+o.note):null,
      h('div',{cls:'mu sm'},o.name+' · '+o.phone+' · '+timeAgo(o.ts)),
      h('div',{cls:'sm'},'📍 '+o.address),
      contactRow(o),
      acts.length?h('div',{cls:'row g8 wrap'},...acts):null);
  }

  function menuTab(){
    const out=[];
    out.push(h('div',{cls:'card'},
      h('div',{cls:'row'},h('b',{},'दुकान खुली है'),toggle(menu.open,()=>{menu.open=!menu.open;save()})),
      h('div',{cls:'row'},h('span',{},'डिलीवरी फ़ीस (₹)'),
        h('input',{type:'number',value:menu.fee,style:'width:120px;margin:0',on:{change:e=>{menu.fee=Number(e.target.value)||0;save()}}}))));
    menu.items.forEach((m,idx)=>out.push(h('div',{cls:'card'},
      h('div',{cls:'row g8'},
        h('input',{value:m.name,style:'margin:0;flex:1',on:{change:e=>{m.name=e.target.value.trim()||m.name;save()}}}),
        h('input',{type:'number',value:m.price,style:'margin:0;width:90px',on:{change:e=>{m.price=Number(e.target.value)||0;save()}}})),
      h('div',{cls:'row',style:'margin-top:8px'},
        h('button',{cls:'btn sm '+(m.on?'ok':'ghost'),on:{click:()=>{m.on=!m.on;save()}}},m.on?'उपलब्ध':'बंद'),
        h('button',{cls:'btn sm bad',on:{click:()=>{if(confirm('यह आइटम हटाएँ?')){menu.items.splice(idx,1);save()}}}},'हटाएँ')))));
    const ni=h('input',{placeholder:'नया आइटम का नाम'}),np=h('input',{type:'number',placeholder:'दाम (₹)'});
    out.push(h('div',{cls:'card'},h('b',{},'नया आइटम जोड़ें'),ni,np,
      h('button',{cls:'btn full',style:'margin-top:10px',on:{click:()=>{
        const n=ni.value.trim(),p=Number(np.value);
        if(!n||!p)return toast('नाम और दाम भरें');
        menu.items.push({id:'i'+Date.now(),name:n,price:p,on:true});
        ni.value='';np.value='';save();
      }}},'जोड़ें')));
    return out;
  }

  function statsTab(){
    const today=new Date().toDateString(),week=Date.now()-7*864e5;
    const done=orders.filter(o=>o.status==='delivered');
    const td=done.filter(o=>new Date(o.ts).toDateString()===today),wk=done.filter(o=>o.ts>=week);
    const cancelled=orders.filter(o=>['rejected','cancelled'].includes(o.status)).length;
    const cnt={};done.forEach(o=>o.items.forEach(i=>{cnt[i.name]=(cnt[i.name]||0)+i.qty}));
    const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const online=agents.filter(a=>a.online);
    return [
      h('div',{cls:'stats'},stat('आज के ऑर्डर',td.length),stat('आज की बिक्री',money(sumOf(td))),stat('7 दिन की बिक्री',money(sumOf(wk))),stat('कुल ऑर्डर',done.length),stat('कुल बिक्री',money(sumOf(done))),stat('रद्द / मना',cancelled)),
      h('h2',{},'🛵 ऑनलाइन एजेंट'),
      online.length?h('div',{cls:'card'},online.map(a=>h('div',{cls:'row'},h('span',{},a.name||'एजेंट'),h('span',{cls:'badge s-ready'},'ऑनलाइन')))):empty('अभी कोई एजेंट ऑनलाइन नहीं'),
      h('h2',{},'🔥 सबसे ज़्यादा बिकने वाले'),
      top.length?h('div',{cls:'card'},top.map(([n,q])=>h('div',{cls:'row'},h('span',{},n),h('b',{},q+' प्लेट')))):empty('अभी डेटा नहीं')
    ];
  }

  function draw(){
    const ae=document.activeElement;
    if(ae&&v.contains(ae)&&ae.tagName==='INPUT')return;
    const act=orders.filter(o=>ACTIVE.includes(o.status)).sort((a,b)=>a.ts-b.ts);
    setCount('Dhaba रेस्टोरेंट',orders.filter(o=>o.status==='new').length);
    const out=[header('🍳 रेस्टोरेंट',menu.open?'🟢 दुकान खुली है':'🔴 दुकान बंद है',[
      h('button',{cls:'btn ghost icon',title:'सूचना चालू करें',on:{click:askNotif}},'🔔'),
      h('button',{cls:'btn ghost sm',on:{click:()=>signOut(auth)}},'लॉगआउट')])];
    out.push(tabs([['orders','ऑर्डर',act.length],['menu','मेन्यू'],['stats','रिपोर्ट']],tab,k=>{tab=k;draw()}));
    if(tab==='orders'){
      if(!act.length)out.push(empty('अभी कोई चालू ऑर्डर नहीं ✨'));
      act.forEach(o=>out.push(ocard(o)));
    }else if(tab==='menu'){
      out.push(...menuTab());
    }else{
      out.push(...statsTab());
    }
    v.replaceChildren(...out);
  }

  onSnapshot(doc(db,'menu','main'),s=>{
    if(s.exists()){const d=s.data();menu={open:d.open!==false,fee:Number(d.fee)||0,items:d.items||[]}}
    draw();
  },()=>draw());
  onSnapshot(collection(db,'agents'),s=>{agents=s.docs.map(d=>({id:d.id,...d.data()}));draw()},()=>{});
  onSnapshot(query(collection(db,'orders'),orderBy('ts','desc'),limit(200)),s=>{
    if(!first)s.docChanges().forEach(c=>{
      if(c.type==='added'){
        const o=c.doc.data();
        beep();
        notify('नया ऑर्डर 🎉',o.items.map(i=>i.name).join(', '));
        toast('नया ऑर्डर आया!');
      }
    });
    first=false;
    orders=s.docs.map(d=>({id:d.id,...d.data()}));
    draw();
  });
});
