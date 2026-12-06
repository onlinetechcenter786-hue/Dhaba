import { auth, db, signInAnonymously, doc, collection, addDoc, onSnapshot, DEFAULT_MENU, FLOW, ST, h, topBanner, safe } from "./common.js";

const v = document.getElementById('v');
let menu = DEFAULT_MENU, cart = {}, form = { n: '', p: '', a: '' }, mine = null, uid = null, unsub = null;

function track(id) {
  unsub && unsub();
  unsub = onSnapshot(doc(db, 'orders', id), s => {
    mine = s.exists() ? { id: s.id, ...s.data() } : null;
    draw();
  });
}

const items = () => menu.filter(m => m.on && cart[m.id]).map(m => ({ name: m.name, qty: cart[m.id], price: m.price }));

function draw(force) {
  if (!force && document.activeElement?.tagName === 'INPUT') return;

  const it = items();
  const tot = it.reduce((a, i) => a + i.qty * i.price, 0);
  const count = it.reduce((a, i) => a + i.qty, 0);
  const f = (k, ph, t) => h('input', {
    placeholder: ph,
    value: form[k],
    type: t || 'text',
    on: { input: e => form[k] = e.target.value }
  });

  const activeMenu = menu.filter(m => m.on);
  const out = [
    topBanner('bag', 'लाइट डिलीवरी', 'ताज़ा और तेज़ होम डिलीवरी', count ? count + ' आइटम' : 'मेन्यू')
  ];

  if (mine) {
    const i = FLOW.indexOf(mine.status);
    out.push(
      h('h2', {}, 'लाइव ऑर्डर स्टेटस', h('span', { cls: 'sec-count' }, '#' + mine.id.slice(-4).toUpperCase())),
      h('div', { cls: 'card card-soft' },
        h('div', { cls: 'row' },
          h('b', { style: 'font-size:16px' }, ST[mine.status] || mine.status),
          h('span', { cls: 'tag st-' + mine.status }, '₹' + mine.total)
        ),
        h('div', { cls: 'steps' }, FLOW.map((s, k) => h('i', { cls: k <= i ? 'd' : '' }))),
        h('div', { cls: 'step-labels' },
          h('span', {}, 'नया'),
          h('span', {}, 'तैयार'),
          h('span', {}, 'रेडी'),
          h('span', {}, 'रास्ते में'),
          h('span', {}, 'डिलीवर')
        ),
        h('div', { cls: 'mu', style: 'margin-top:6px' }, mine.items.map(x => x.qty + ' × ' + x.name).join(', ')),
        mine.agent ? h('div', { style: 'margin-top:6px;font-weight:700;font-size:13px' }, '🛵 डिलीवरी पार्टनर: ' + mine.agent) : ''
      )
    );
  }

  out.push(h('h2', {}, 'आज का मेन्यू', h('span', { cls: 'sec-count' }, activeMenu.length + ' उपलब्ध')));

  if (!activeMenu.length) {
    out.push(h('div', { cls: 'card empty-state' }, 'अभी कोई आइटम उपलब्ध नहीं है।'));
  } else {
    activeMenu.forEach(m => {
      const q = cart[m.id] || 0;
      out.push(
        h('div', { cls: 'card row' },
          h('div', { cls: 'col' },
            h('b', { style: 'font-size:15px' }, m.name),
            h('span', { cls: 'price-tag' }, '₹' + m.price)
          ),
          h('div', { cls: 'q' },
            h('button', {
              cls: 's',
              on: { click: () => { cart[m.id] = Math.max(0, q - 1); draw(1); } }
            }, '−'),
            h('b', {}, q),
            h('button', {
              on: { click: () => { cart[m.id] = q + 1; draw(1); } }
            }, '+')
          )
        )
      );
    });
  }

  out.push(
    h('h2', {}, 'डिलीवरी विवरण'),
    h('div', { cls: 'card' },
      f('n', 'आपका पूरा नाम'),
      f('p', 'मोबाइल नंबर', 'tel'),
      f('a', 'पूरा डिलीवरी पता (मकान/गली/लैंडमार्क)'),
      h('button', {
        cls: 'btn-primary-lg',
        disabled: !tot,
        on: { click: place }
      }, tot ? `ऑर्डर करें · ₹${tot}` : 'मेन्यू से आइटम चुनें')
    )
  );

  v.replaceChildren(...out);
}

async function place() {
  const it = items();
  if (!form.n.trim() || !form.p.trim() || !form.a.trim()) return alert('नाम, फ़ोन और पता भरें');
  await safe((async () => {
    const r = await addDoc(collection(db, 'orders'), {
      ownerUid: uid,
      status: 'new',
      items: it,
      total: it.reduce((a, i) => a + i.qty * i.price, 0),
      name: form.n.trim(),
      phone: form.p.trim(),
      address: form.a.trim(),
      ts: Date.now()
    });
    try { localStorage.setItem('myOrder', r.id); } catch (e) {}
    cart = {};
    track(r.id);
    draw(1);
  })());
}

try {
  uid = (await signInAnonymously(auth)).user.uid;
} catch (e) {
  v.textContent = 'कनेक्ट नहीं हो पाया। Firebase में Anonymous लॉगिन चालू करें।';
  throw e;
}

onSnapshot(doc(db, 'menu', 'main'), s => {
  const d = s.exists() && s.data().items;
  menu = d && d.length ? d : DEFAULT_MENU;
  draw();
}, () => draw());

try {
  const id = localStorage.getItem('myOrder');
  id && track(id);
} catch (e) {}

draw(1);
