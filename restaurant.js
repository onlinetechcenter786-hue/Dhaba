import { db, staffGate, doc, collection, setDoc, updateDoc, onSnapshot, query, orderBy, limit, DEFAULT_MENU, h, topBanner, orderCard, safe } from "./common.js";

function beep() {
  try {
    const c = new AudioContext(), o = c.createOscillator();
    o.connect(c.destination);
    o.frequency.value = 880;
    o.start();
    setTimeout(() => { o.stop(); c.close(); }, 450);
  } catch (e) {}
}

staffGate('restaurant', 'रेस्टोरेंट पैनल', (u, v) => {
  let orders = [], menu = DEFAULT_MENU, first = true;
  const set = (id, s) => safe(updateDoc(doc(db, 'orders', id), { status: s }));
  const save = () => safe(setDoc(doc(db, 'menu', 'main'), { items: menu }));

  function draw() {
    if (document.activeElement?.tagName === 'INPUT') return;

    const activeOrders = orders.filter(o => ['new', 'accepted'].includes(o.status));
    const dn = orders.filter(o => o.status === 'delivered' && new Date(o.ts).toDateString() === new Date().toDateString());
    const todaySale = dn.reduce((s, o) => s + o.total, 0);

    const out = [
      topBanner('chef', 'रेस्टोरेंट पैनल', 'ऑर्डर और मेन्यू नियंत्रण', activeOrders.length + ' सक्रिय'),
      h('h2', {}, 'आज की बिक्री'),
      h('div', { cls: 'card stat-box' },
        h('div', { cls: 'col' },
          h('span', { cls: 'mu' }, 'आज डिलीवर हुए ऑर्डर'),
          h('b', { style: 'font-size:16px' }, dn.length + ' ऑर्डर पूरे')
        ),
        h('div', { cls: 'stat-val' }, '₹' + todaySale)
      ),
      h('h2', {}, 'नए और चालू ऑर्डर', h('span', { cls: 'sec-count' }, activeOrders.length))
    ];

    if (!activeOrders.length) {
      out.push(h('div', { cls: 'card empty-state' }, 'अभी कोई नया या चालू ऑर्डर नहीं है।'));
    } else {
      activeOrders.forEach(o => {
        const btns = o.status === 'new'
          ? [
              h('button', { cls: 'g', on: { click: () => set(o.id, 'accepted') } }, 'स्वीकार करें'),
              h('button', { cls: 'danger', on: { click: () => set(o.id, 'rejected') } }, 'मना करें')
            ]
          : [
              h('button', { on: { click: () => set(o.id, 'ready') } }, 'पिकअप के लिए तैयार है')
            ];
        out.push(orderCard(o, btns));
      });
    }

    out.push(h('h2', {}, 'मेन्यू बदलें', h('span', { cls: 'sec-count' }, menu.length + ' आइटम')));

    menu.forEach(m => {
      out.push(
        h('div', { cls: 'card' },
          h('input', {
            value: m.name,
            placeholder: 'आइटम का नाम',
            on: { change: e => { m.name = e.target.value; save(); } }
          }),
          h('div', { cls: 'row', style: 'margin-top:4px' },
            h('input', {
              type: 'number',
              value: m.price,
              placeholder: 'दाम (₹)',
              on: { change: e => { m.price = +e.target.value || 0; save(); } }
            }),
            h('button', {
              cls: m.on ? 'g' : 's',
              style: 'margin-top:8px;white-space:nowrap',
              on: { click: () => { m.on = !m.on; save(); draw(); } }
            }, m.on ? 'उपलब्ध' : 'बंद')
          )
        )
      );
    });

    out.push(
      h('div', { cls: 'footer-bar' },
        h('button', { cls: 's', on: { click: () => import('./common.js').then(m => m.auth.signOut()) } }, 'लॉगआउट')
      )
    );

    v.replaceChildren(...out);
  }

  onSnapshot(doc(db, 'menu', 'main'), s => {
    const d = s.exists() && s.data().items;
    menu = d && d.length ? d : DEFAULT_MENU;
    draw();
  });

  onSnapshot(query(collection(db, 'orders'), orderBy('ts', 'desc'), limit(60)), s => {
    if (!first && s.docChanges().some(c => c.type === 'added')) beep();
    first = false;
    orders = s.docs.map(d => ({ id: d.id, ...d.data() }));
    draw();
  });
});
