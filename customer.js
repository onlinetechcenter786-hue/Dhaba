import {auth,db,onAuthStateChanged,signOut,doc,collection,addDoc,updateDoc,onSnapshot,query,where,DEFAULT_MENU,ST,h,money,timeAgo,badge,toast,safe,sheet,initTheme,themeToggle,setCount,notify} from "./common.js";
import {GoogleAuthProvider,signInWithPopup,linkWithPopup} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
initTheme();
const v=document.getElementById('v');
let menu={...DEFAULT_MENU,items:[...DEFAULT_MENU.items]},cart={},orders=[],tab='menu',uid='',q='',cat='',prof={},favs=[],unsubs=[];
try{prof=JSON.parse(localStorage.getItem('prof')||'{}');favs=JSON.parse(localStorage.getItem('favs')||'[]')}catch(e){}
const DONE=['delivered','rejected','cancelled'];
const TRACK=[['new','ऑर्डर मिला'],['accepted','बन रहा है'],['ready','तैयार'],['picked','रास्ते में'],['delivered','पहुँच गया']];
const empty=t=>h('div',{cls:'empty'},t);
const oid=o=>o.id.slice(-4).toUpperCase();
const cartItems=()=>menu.items.filter(m=>m.on&&cart[m.id]).map(m=>({id:m.id,name:m.name,qty:cart[m.id],price:m.price}));
const subOf=a=>a.reduce((s,i)=>s+i.qty*i.price,0);
const validPhone=p=>/^\d{10}$/.test(String(p||'').replace(/\D/g,''));
const chg=(id,d)=>{cart[id]=Math.max(0,(cart[id]||0)+d);if(!cart[id])delete cart[id];draw()};
const fav=id=>{favs=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];try{localStorage.setItem('favs',JSON.stringify(favs))}catch(e){}draw()};

function track(o){
  const i=TRACK.findIndex(t=>t[0]===o.status);if(i<0)return null;
  return h('div',{cls:'track'},TRACK.map(([k,t],j)=>h('div',{cls:'tr'+((j<i||o.status==='delivered')?' done':'')+((j===i&&o.status!=='delivered')?' now':'')},h('i'),h('span',{},t))));
}
function orderCard(o){
  const acts=[];
  if(o.status==='new')acts.push(h('button',{cls:'btn sm bad',on:{click:()=>cancelOrder(o)}},'रद्द करें'));
  if(DONE.includes(o.status))acts.push(h('button',{cls:'btn sm ghost',on:{click:()=>reorder(o)}},'फिर से मंगाएँ'));
  return h('div',{cls:'card'},h('div',{cls:'row'},h('b',{},'#'+oid(o)),badge(o.status)),track(o),
    h('div',{cls:'sm'},o.items.map(i=>i.qty+' × '+i.name).join(', ')),
    h('div',{cls:'mu sm'},'कुल '+money(o.total)+' · '+timeAgo(o.ts)),
    (o.status==='picked'&&o.agent)?h('div',{cls:'sm'},'🛵 '+o.agent+' आपका ऑर्डर लेकर आ रहे हैं'):null,
    acts.length?h('div',{cls:'row g8 wrap'},...acts):null);
}

// वैकल्पिक फ़ील्ड: img, desc, rating, tag, veg(true/false), cat
function card(m){
  const n=cart[m.id]||0;
  return h('div',{cls:'fc'},
    m.img?h('img',{src:m.img,alt:m.name,loading:'lazy'}):h('div',{cls:'ph'},'🍽️'),
    h('div',{cls:'fb'},
      h('div',{cls:'fn'},typeof m.veg==='boolean'?h('span',{cls:m.veg?'veg':'nonveg'}):null,(typeof m.veg==='boolean'?' ':'')+m.name),
      m.desc?h('div',{cls:'mu sm clamp'},m.desc):null,
      (m.rating||m.tag)?h('div',{cls:'rt'},'★ '+[m.rating,m.tag].filter(Boolean).join(' | ')):null,
      h('div',{cls:'row'},h('b',{cls:'pr'},money(m.price)),h('button',{cls:'heart',on:{click:()=>fav(m.id)}},favs.includes(m.id)?'❤️':'♡')),
      n?h('div',{cls:'stepper'},h('button',{on:{click:()=>chg(m.id,-1)}},'−'),h('b',{},String(n)),h('button',{on:{click:()=>chg(m.id,1)}},'+'))
       :h('button',{cls:'add',disabled:!menu.open,on:{click:()=>chg(m.id,1)}},'ADD +')));
}
const listBox=h('div',{cls:'grid'});
function renderList(){
  const s=q.trim().toLowerCase();
  const shown=menu.items.filter(m=>m.on&&(!s||String(m.name).toLowerCase().includes(s))&&(!cat||(cat==='❤'?favs.includes(m.id):m.cat===cat)));
  listBox.replaceChildren(...(shown.length?shown.map(card):[empty(s?'"'+q.trim()+'" नहीं मिला':cat==='❤'?'अभी कोई पसंदीदा नहीं':'अभी कोई आइटम उपलब्ध नहीं')]));
}
const search=h('input',{type:'search',placeholder:'खाना खोजें…',on:{input:e=>{q=e.target.value;renderList()}}});
const searchBox=h('label',{cls:'searchbox'},'🔍',search);

function draw(){
  if(document.activeElement===search){renderList();return}
  const items=cartItems(),count=items.reduce((a,i)=>a+i.qty,0),sub=subOf(items);
  const active=orders.filter(o=>!DONE.includes(o.status)).sort((a,b)=>b.ts-a.ts);
  const nm=((auth.currentUser&&auth.currentUser.displayName)||'').split(' ')[0];
  const out=[];
  if(tab==='menu'){
    out.push(h('div',{cls:'hero'},
      h('div',{cls:'row'},h('div',{},h('div',{cls:'logo'},'🍽️ Dhaba'),h('div',{cls:'sm'},'📍 डिलीवरी '+money(menu.fee)+' · 💵 नकद')),
        h('button',{cls:'cartbtn',on:{click:()=>count?checkout(items,sub):toast('कार्ट खाली है')}},'🛒 कार्ट'+(count?' ('+count+')':''))),
      h('h1',{},nm?'भूख लगी है, '+nm+'? 😋':'भूख लगी है? 😋'),
      h('div',{cls:'sm'},'आपका पसंदीदा खाना अब आपके दरवाज़े पर!')));
    if(!menu.open)out.push(h('div',{cls:'alert'},'अभी दुकान बंद है। थोड़ी देर बाद फिर कोशिश करें।'));
    out.push(searchBox);
    const cats=[...new Set(menu.items.filter(m=>m.on&&m.cat).map(m=>m.cat))];
    if(cats.length||favs.length)out.push(h('div',{cls:'chips'},...[['','सब'],...cats.map(c=>[c,c]),...(favs.length?[['❤','❤️ पसंदीदा']]:[])].map(([k,t])=>h('button',{cls:'chip'+(cat===k?' on':''),on:{click:()=>{cat=k;draw()}}},t))));
    if(active.length){out.push(h('h2',{},'चल रहा ऑर्डर'));out.push(orderCard(active[0]))}
    out.push(h('h2',{},'⭐ मेन्यू'));renderList();out.push(listBox);
    if(count)out.push(h('div',{cls:'bar'},h('div',{},h('div',{cls:'mu sm'},count+' आइटम'),h('b',{},money(sub+menu.fee))),h('button',{cls:'btn',on:{click:()=>checkout(items,sub)}},'कार्ट देखें →')));
  }else if(tab==='orders'){
    out.push(h('div',{cls:'top'},h('div',{cls:'ttl'},'🧾 मेरे ऑर्डर')));
    if(!orders.length)out.push(empty('अभी तक कोई ऑर्डर नहीं। मेन्यू से कुछ चुनिए!'));
    [...orders].sort((a,b)=>b.ts-a.ts).forEach(o=>out.push(orderCard(o)));
  }else{
    const u=auth.currentUser||{};
    out.push(h('div',{cls:'top'},h('div',{cls:'ttl'},'👤 मेरा खाता')));
    out.push(h('div',{cls:'card'},h('b',{},u.displayName||'ग्राहक'),h('div',{cls:'mu sm'},u.email||''),
      h('div',{cls:'row'},h('span',{},'थीम बदलें'),themeToggle()),
      h('button',{cls:'btn bad full',style:'margin-top:8px',on:{click:()=>signOut(auth)}},'लॉगआउट')));
  }
  out.push(h('nav',{cls:'nav'},[['menu','🍽️','मेन्यू'],['orders','🧾','ऑर्डर',active.length],['me','👤','खाता']].map(([k,i,t,n])=>h('button',{cls:tab===k?'on':'',on:{click:()=>{tab=k;draw()}}},h('span',{},i+(n?' '+n:'')),t))));
  v.replaceChildren(...out);
}

function checkout(items,sub){
  const inp=(k,ph,t)=>h('input',{placeholder:ph,type:t||'text',value:prof[k]||'',on:{input:e=>{prof[k]=e.target.value}}});
  const note=h('input',{placeholder:'ख़ास बात (जैसे कम मिर्च) — वैकल्पिक'});
  const bg=sheet('🛒 आपका कार्ट',h('div',{},
    h('div',{cls:'card'},items.map(i=>h('div',{cls:'row sm'},h('span',{},i.qty+' × '+i.name),h('span',{},money(i.qty*i.price)))),
      h('div',{cls:'row sm mu'},h('span',{},'डिलीवरी फ़ीस'),h('span',{},money(menu.fee))),
      h('div',{cls:'row'},h('b',{},'कुल'),h('b',{style:'color:var(--ac)'},money(sub+menu.fee)))),
    inp('name','आपका नाम'),inp('phone','फ़ोन नंबर (10 अंक)','tel'),inp('address','पूरा पता'),note,
    h('div',{cls:'mu sm',style:'margin-top:8px'},'💵 भुगतान डिलीवरी पर नकद'),
    h('button',{cls:'btn full',style:'margin-top:12px',on:{click:()=>place(items,sub,note.value,bg)}},'ऑर्डर कन्फ़र्म करें')));
}
async function place(items,sub,note,bg){
  if(!prof.name||!prof.name.trim())return toast('अपना नाम लिखें');
  if(!validPhone(prof.phone))return toast('फ़ोन नंबर 10 अंक का लिखें');
  if(!prof.address||!prof.address.trim())return toast('डिलीवरी का पता लिखें');
  if(!menu.open)return toast('दुकान अभी बंद है');
  prof.phone=prof.phone.replace(/\D/g,'');
  try{localStorage.setItem('prof',JSON.stringify(prof))}catch(e){}
  const data={ownerUid:uid,status:'new',items:items.map(({name,qty,price})=>({name,qty,price})),subtotal:sub,fee:menu.fee,total:sub+menu.fee,name:prof.name.trim(),phone:prof.phone,address:prof.address.trim(),note:(note||'').trim().slice(0,200),ts:Date.now()};
  const ok=await safe(addDoc(collection(db,'orders'),data),'ऑर्डर नहीं गया, दोबारा कोशिश करें');
  if(ok){cart={};bg.remove();tab='orders';toast('ऑर्डर मिल गया! 🎉');draw()}
}
async function cancelOrder(o){
  if(!confirm('यह ऑर्डर रद्द करें?'))return;
  if(await safe(updateDoc(doc(db,'orders',o.id),{status:'cancelled'}),'रद्द नहीं हुआ'))toast('ऑर्डर रद्द हो गया');
}
function reorder(o){
  cart={};o.items.forEach(i=>{const m=menu.items.find(x=>x.name===i.name&&x.on);if(m)cart[m.id]=i.qty});
  tab='menu';draw();toast(Object.keys(cart).length?'आइटम कार्ट में डाल दिए':'ये आइटम अभी मेन्यू में नहीं हैं');
}

function stopAll(){unsubs.forEach(f=>f());unsubs=[];orders=[];cart={};uid=''}
function loginScreen(){
  const go=async()=>{
    const p=new GoogleAuthProvider(),cu=auth.currentUser;
    try{
      if(cu&&cu.isAnonymous){try{await linkWithPopup(cu,p)}catch(err){if(err.code==='auth/credential-already-in-use'||err.code==='auth/email-already-in-use')await signInWithPopup(auth,p);else throw err}}
      else await signInWithPopup(auth,p);
      const u=auth.currentUser;if(u&&!u.isAnonymous)startApp(u);
    }catch(err){
      if(err.code==='auth/popup-closed-by-user'||err.code==='auth/cancelled-popup-request')return;
      console.error(err);toast('लॉगिन नहीं हुआ ('+(err.code||err.message)+')');
    }
  };
  v.replaceChildren(h('div',{cls:'login'},h('h1',{},'🍽️ Dhaba'),h('div',{cls:'card'},
    h('div',{},'ऑर्डर करने के लिए अपने Google खाते से लॉगिन करें।'),
    h('button',{cls:'btn full',style:'margin-top:12px',on:{click:go}},'Google से लॉगिन करें'),
    h('div',{cls:'mu sm'},'अगर लॉगिन न खुले तो इस लिंक को Chrome या Safari में खोलें।'))));
}
function startApp(u){
  if(uid===u.uid&&unsubs.length)return;
  stopAll();uid=u.uid;
  if(!prof.name&&u.displayName)prof.name=u.displayName;
  unsubs.push(onSnapshot(doc(db,'menu','main'),s=>{
    if(s.exists()){const d=s.data();menu={open:d.open!==false,fee:Number(d.fee)||0,items:d.items||[]}}
    draw();
  },()=>draw()));
  let first=true;
  unsubs.push(onSnapshot(query(collection(db,'orders'),where('ownerUid','==',uid)),s=>{
    const prev=orders;orders=s.docs.map(d=>({id:d.id,...d.data()}));
    if(!first)orders.forEach(o=>{const p=prev.find(x=>x.id===o.id);if(p&&p.status!==o.status){toast('#'+oid(o)+': '+ST[o.status]);notify('Dhaba',ST[o.status]+' (#'+oid(o)+')')}});
    first=false;setCount('Dhaba',orders.filter(o=>!DONE.includes(o.status)).length);draw();
  }));
  draw();
}
onAuthStateChanged(auth,u=>{if(!u||u.isAnonymous){stopAll();loginScreen();return}startApp(u)});
