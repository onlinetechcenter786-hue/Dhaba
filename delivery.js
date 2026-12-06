import { db, staffGate, doc, collection, updateDoc, onSnapshot, query, orderBy, limit, h, topBanner, orderCard, safe } from "./common.js";

staffGate('delivery', 'डिलीवरी पैनल', (u, v) => {
  let orders = [];
  const nameKey = 'agentName';
  let nm = '';
  try { nm = localStorage.getItem(nameKey) || ''; } catch (e) {}

  const inp = h('input', { placeholder: 'आपका नाम (डिलीवरी पार्टनर)', value: nm });
  const upd = (id, d) => safe(updateDoc(doc(db, 'orders', id), d));

  function draw() {
    if (document.activeElement === inp) return;

    const readyList = orders.filter(o => o.status === 'ready');
    const myActive = orders.filter(o => o.status === 'picked' && o.agentUid === u.uid);
    const dn = orders.filter(o => o.status === 'delivered' && o.agentUid === u.uid && new Date(o.ts).toDateString() === new Date().toDateString());

    const out = [
      topBanner('bike', 'डिलीवरी पैनल', 'पिकअप और डिलीवरी ट्रैकर', dn.length + ' आज पूरे'),
      h('div', { cls: 'card' },
        h('div', { style: 'font-weight:700' }, 'पार्टनर प्रोफ़ाइल'),
        inp
      ),
      h('h2', {}, 'पिकअप के लिए तैयार', h('span', { cls: 'sec-count' }, readyList.length))
    ];

    if (!readyList.length) {
      out.push(h('div', { cls: 'card empty-state' }, 'अभी पिकअप के लिए कोई ऑर्डर तैयार नहीं है।'));
    } else {
      readyList.forEach(o => {
        out.push(orderCard(o, [
          h('button', {
            style: 'flex:1',
            on: {
              click: () => {
                const n = inp.value.trim() || 'डिलीवरी पार्टनर';
                try { localStorage.setItem(nameKey, n); } catch (e) {}
                upd(o.id, { status: 'picked', agent: n, agentUid: u.uid });
              }
            }
          }, 'मैं लूँगा')
        ]));
      });
    }

    out.push(h('h2', {}, 'मेरे रास्ते वाले ऑर्डर', h('span', { cls: 'sec-count' }, myActive.length)));

    if (!myActive.length) {
      out.push(h('div', { cls: 'card empty-state' }, 'आपके रास्ते में अभी कोई ऑर्डर नहीं है।'));
    } else {
      myActive.forEach(o => {
        out.push(orderCard(o, [
          h('button', {
            cls: 'g',
            style: 'flex:1',
            on: { click: () => upd(o.id, { status: 'delivered' }) }
          }, 'डिलीवर हो गया'),
          h('a', {
            href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.address),
            target: '_blank',
            rel: 'noopener'
          }, h('button', { cls: 's' }, 'मैप खोलें'))
        ]));
      });
    }

    out.push(
      h('h2', {}, 'आज की डिलीवरी'),
      h('div', { cls: 'card stat-box' },
        h('span', { cls: 'mu' }, 'आज आपके द्वारा पूरे किए गए ऑर्डर'),
        h('span', { cls: 'stat-val' }, dn.length + ' पूरे')
      ),
      h('div', { cls: 'footer-bar' },
        h('button', { cls: 's', on: { click: () => import('./common.js').then(m => m.auth.signOut()) } }, 'लॉगआउट')
      )
    );

    v.replaceChildren(...out);
  }

  onSnapshot(query(collection(db, 'orders'), orderBy('ts', 'desc'), limit(60)), s => {
    orders = s.docs.map(d => ({ id: d.id, ...d.data() }));
    draw();
  });
});
