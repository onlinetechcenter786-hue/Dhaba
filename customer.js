import {auth,db,signInAnonymously,doc,collection,addDoc,updateDoc,onSnapshot,query,where,DEFAULT_MENU,ST,h,money,timeAgo,badge,tabs,toast,safe,sheet,initTheme,header,setCount,notify} from "./common.js";

initTheme();
const v=document.getElementById('v');
let menu={...DEFAULT_MENU,items:[...DEFAULT_MENU.items]};
let cart={},orders=[],tab='menu',uid='',q='';
let prof={};try{prof=JSON.parse(localStorage.getItem('prof')||'{}')}catch(err){}
const DONE=['delivered','rejected','cancelled'];
const TRACK=[['new','ऑर्डर मिला'],['accepted','बन रहा है'],['ready','तैयार'],['picked','रास्ते में'],['delivered','पहुँच गया']];
const empty=t=>h('div',{cls:'empty'},t);
const oid=o=>o.id.slice(-4).toUpperCase();
const cartItems=()=>menu.items.filter(m=>m.on&&cart[m.id]).map(m=>({id:m.id,name:m.name,qty:cart[m.id],price:m.price}));
const subOf=items=>items.reduce((a,i)=>a+i.qty*i.price,0);
const validPhone=p=>/^\d{10}$/.test(String(p||'').replace(/\D/g,''));

function chg(id,d){cart[id]=Math.max(0,(cart[id]||0)+d);if(!cart[id])delete cart[id];draw()}

/* ---------- ऑर्डर ट्रैकिंग लाइन ---------- */
function track(o){
  const i=TRACK.findIndex(t=>t[0]===o.status);
  if(i<0)return null;
  return h('div',{cls:'track'},TRACK.map(([k,t],j)=>
    h('div',{cls:'tr'+((j<i||o.status==='delivered')?' done':'')+((j===i&&o.status!=='delivered')?' now':'')},h('i'),h('span',{},t))));
}

function orderCard(o){
  const acts=[];
  if(o.status==='new')acts.push(h('button',{cls:'btn sm bad',on:{click:()=>cancelOrder(o)}},'रद्द करें'));
  if(DONE.includes(o.status))acts.push(h('button',{cls:'btn sm ghost',on:{click:()=>reorder(o)}},'फिर से मंगाएँ'));
  return h('div',{cls:'card'},
    h('div',{cls:'row'},h('b',{},'#'+oid(o)),badge(o.status)),
    track(o),
    h('div',{cls:'sm'},o.items.map(i=>i.qty+' × '+i.name).join(', ')),
    h('div',{cls:'mu sm'},'कुल '+money(o.total)+' · '+timeAgo(o.ts)),
    (o.status==='picked'&&o.agent)?h('div',{cls:'sm'},'🛵 '+o.agent+' आपका ऑर्डर लेकर आ रहे हैं'):null,
    acts.length?h('div',{cls:'row g8 wrap'},...acts):null);
}

/* ---------- मेन्यू: Zomato जैसा डिश कार्ड ---------- */
// वैकल्पिक फ़ील्ड (मेन्यू में हों तो दिखेंगे): img, desc, rating, veg (true/false)
function dish(m){
  const n=cart[m.id]||0;
  const media=m.img?h('img',{src:m.img,alt:m.name,loading:'lazy'}):h('div',{cls:'ph'},'🍽️');
  const act=n
    ?h('div',{cls:'stepper'},
        h('button',{on:{click:()=>chg(m.id,-1)}},'−'),
        h('b',{},String(n)),
        h('button',{on:{click:()=>chg(m.id,1)}},'+'))
    :h('button',{cls:'add',disabled:!menu.open,on:{click:()=>chg(m.id,1)}},'ADD');
  return h('div',{cls:'dish'},
    h('div',{cls:'dish-info'},
      typeof m.veg==='boolean'?h('span',{cls:m.veg?'veg':'nonveg'}):null,
      h('div',{cls:'dish-name'},m.name),
      m.rating?h('div',{},h('span',{cls:'rate'},'★ '+m.rating)):null,
      h('div',{cls:'dish-price'},money(m.price)),
      m.desc?h('div',{cls:'mu sm'},m.desc):null),
    h('div',{cls:'dish-media'},media,h('div',{cls:'dish-act'},act)));
}

const listBox=h('div',{cls:'menulist'});
function renderList(){
  const s=q.trim().toLowerCase();
  const shown=menu.items.filter(m=>m.on&&(!s||String(m.name).toLowerCase().includes(s)));
  listBox.replaceChildren(...(shown.length?shown.map(dish):[empty(s?'"'+q.trim()+'" नहीं मिला':'अभी कोई आइटम उपलब्ध नहीं')]));
}
const search=h('input',{type:'search',placeholder:'आइटम खोजें',on:{input:e=>{q=e.target.value;renderList()}}});
const searchBox=h('label',{cls:'searchbox'},'🔍',search);

function draw(){
  if(document.activeElement===search){renderList();return}
  const items=cartItems(),count=items.reduce((a,i)=>a+i.qty,0),sub=subOf(items);
  const active=orders.filter(o=>!DONE.includes(o.status)).sort((a,b)=>b.ts-a.ts);
  const out=[header('🍽️ Dhaba','ताज़ा खाना, सीधे आपके दरवाज़े तक')];
  if(!menu.open)out.push(h('div',{cls:'alert'},'अभी दुकान बंद है। थोड़ी देर बाद फिर कोशिश करें।'));
  out.push(tabs([['menu','मेन्यू'],['orders','मेरे ऑर्डर',active.length]],tab,k=>{tab=k;draw()}));
  if(tab==='menu'){
    out.push(h('div',{cls:'chips'},h('span',{cls:'chip'},'🛵 डिलीवरी '+money(menu.fee)),h('span',{cls:'chip'},'💵 डिलीवरी पर नकद')));
    if(active.length){out.push(h('h2',{},'चल रहा ऑर्डर'));out.push(orderCard(active[0]))}
    renderList();
    out.push(searchBox,listBox);
    if(count)out.push(h('div',{cls:'bar'},
      h('div',{},h('div',{cls:'mu sm'},count+' आइटम · डिलीवरी '+money(menu.fee)),h('b',{},money(sub+menu.fee))),
      h('button',{cls:'btn',on:{click:()=>checkout(items,sub)}},'कार्ट देखें →')));
  }else{
    if(!orders.length)out.push(empty('अभी तक कोई ऑर्डर नहीं। मेन्यू से कुछ चुनिए!'));
    [...orders].sort((a,b)=>b.ts-a.ts).forEach(o=>out.push(orderCard(o)));
  }
  v.replaceChildren(...out);
}

function checkout(items,sub){
  const inp=(k,ph,t)=>h('input',{placeholder:ph,type:t||'text',value:prof[k]||'',on:{input:e=>{prof[k]=e.target.value}}});
  const note=h('input',{placeholder:'ख़ास बात (जैसे कम मिर्च) — वैकल्पिक'});
  const body=h('div',{},
    h('div',{cls:'card'},
      items.map(i=>h('div',{cls:'row sm'},h('span',{},i.qty+' × '+i.name),h('span',{},money(i.qty*i.price)))),
      h('div',{cls:'row sm mu'},h('span',{},'डिलीवरी फ़ीस'),h('span',{},money(menu.fee))),
      h('div',{cls:'row'},h('b',{},'कुल'),h('b',{},money(sub+menu.fee)))),
    inp('name','आपका नाम'),
    inp('phone','फ़ोन नंबर (10 अंक)','tel'),
    inp('address','पूरा पता'),
    note,
    h('div',{cls:'mu sm',style:'margin-top:8px'},'💵 भुगतान डिलीवरी पर नकद'),
    h('button',{cls:'btn full',style:'margin-top:12px',on:{click:()=>place(items,sub,note.value,bg)}},'ऑर्डर कन्फ़र्म करें'));
  const bg=sheet('ऑर्डर की पुष्टि',body);
}

async function place(items,sub,note,bg){
  if(!prof.name||!prof.name.trim())return toast('अपना नाम लिखें');
  if(!validPhone(prof.phone))return toast('फ़ोन नंबर 10 अंक का लिखें');
  if(!prof.address||!prof.address.trim())return toast('डिलीवरी का पता लिखें');
  if(!menu.open)return toast('दुकान अभी बंद है');
  prof.phone=prof.phone.replace(/\D/g,'');
  try{localStorage.setItem('prof',JSON.stringify(prof))}catch(err){}
  const data={ownerUid:uid,status:'new',
    items:items.map(({name,qty,price})=>({name,qty,price})),
    subtotal:sub,fee:menu.fee,total:sub+menu.fee,
    name:prof.name.trim(),phone:prof.phone,address:prof.address.trim(),
    note:(note||'').trim().slice(0,200),ts:Date.now()};
  const ok=await safe(addDoc(collection(db,'orders'),data),'ऑर्डर नहीं गया, दोबारा कोशिश करें');
  if(ok){cart={};bg.remove();tab='orders';toast('ऑर्डर मिल गया! 🎉');draw()}
}

async function cancelOrder(o){
  if(!confirm('यह ऑर्डर रद्द करें?'))return;
  const ok=await safe(updateDoc(doc(db,'orders',o.id),{status:'cancelled'}),'रद्द नहीं हुआ');
  if(ok)toast('ऑर्डर रद्द हो गया');
}

function reorder(o){
  cart={};
  o.items.forEach(i=>{const m=menu.items.find(x=>x.name===i.name&&x.on);if(m)cart[m.id]=i.qty});
  tab='menu';draw();
  toast(Object.keys(cart).length?'आइटम कार्ट में डाल दिए':'ये आइटम अभी मेन्यू में नहीं हैं');
}

(async()=>{
  try{uid=(await signInAnonymously(auth)).user.uid}
  catch(err){v.replaceChildren(h('div',{cls:'alert'},'कनेक्ट नहीं हो पाया। Firebase में Anonymous लॉगिन चालू करें।'));return}
  onSnapshot(doc(db,'menu','main'),s=>{
    if(s.exists()){const d=s.data();menu={open:d.open!==false,fee:Number(d.fee)||0,items:d.items||[]}}
    draw();
  },()=>draw());
  let first=true;
  onSnapshot(query(collection(db,'orders'),where('ownerUid','==',uid)),s=>{
    const prev=orders;
    orders=s.docs.map(d=>({id:d.id,...d.data()}));
    if(!first)orders.forEach(o=>{
      const p=prev.find(x=>x.id===o.id);
      if(p&&p.status!==o.status){toast('#'+oid(o)+': '+ST[o.status]);notify('Dhaba',ST[o.status]+' (#'+oid(o)+')')}
    });
    first=false;
    setCount('Dhaba',orders.filter(o=>!DONE.includes(o.status)).length);
    draw();
  });
  draw();
})();
