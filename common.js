import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, setDoc, addDoc, updateDoc, onSnapshot, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export const auth = getAuth(initializeApp(firebaseConfig)), db = getFirestore(auth.app);
export { onAuthStateChanged, signInAnonymously, collection, doc, setDoc, addDoc, updateDoc, onSnapshot, query, orderBy, limit };

export const DEFAULT_MENU = [
  { id: 'a', name: 'वेज बर्गर', price: 80, on: true },
  { id: 'b', name: 'पनीर रोल', price: 70, on: true },
  { id: 'c', name: 'कोल्ड कॉफ़ी', price: 60, on: true }
];

export const ST = {
  new: 'नया ऑर्डर',
  accepted: 'तैयार हो रहा है',
  ready: 'पिकअप के लिए तैयार',
  picked: 'रास्ते में है',
  delivered: 'डिलीवर हो गया',
  rejected: 'रद्द'
};

export const FLOW = ['new', 'accepted', 'ready', 'picked', 'delivered'];

export function h(t, p, ...k) {
  const e = document.createElement(t);
  for (const a in p || {}) {
    if (a === 'on') for (const x in p.on) e.addEventListener(x, p.on[x]);
    else if (a === 'cls') e.className = p[a];
    else e[a] = p[a];
  }
  k.flat().forEach(c => e.append(c && c.nodeType ? c : document.createTextNode(c ?? '')));
  return e;
}

export function svgIcon(name, size = 20) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  const paths = {
    bag: ["M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z", "M3 6h18", "M16 10a4 4 0 01-8 0"],
    chef: ["M6 13.87A4 4 0 017.41 6a5.11 5.11 0 011.05-1.54 5 5 0 017.08 0A5.11 5.11 0 0116.59 6 4 4 0 0118 13.87V21H6z", "M6 17h12"],
    bike: ["M5.5 17a2.5 2.5 0 100-5 2.5 2.5 0 000 5z", "M18.5 17a2.5 2.5 0 100-5 2.5 2.5 0 000 5z", "M15 6h3l2 5", "M12 17v-5l-3-3 4-3 2 3h2"],
    pin: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 7a3 3 0 100 6 3 3 0 000-6z"],
    user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 3a4 4 0 100 8 4 4 0 000-8z"]
  };

  (paths[name] || paths.bag).forEach(d => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  });
  return svg;
}

export function topBanner(iconName, title, subtitle, badgeText) {
  return h('div', { cls: 'hero' },
    h('div', { cls: 'col' },
      h('div', { cls: 'hero-title' }, svgIcon(iconName, 22), title),
      subtitle ? h('div', { cls: 'hero-sub' }, subtitle) : ''
    ),
    badgeText ? h('span', { cls: 'hero-badge' }, badgeText) : ''
  );
}

export function orderCard(o, btns) {
  const statusClass = 'tag st-' + (o.status || 'new');
  return h('div', { cls: 'card' },
    h('div', { cls: 'row' },
      h('b', { style: 'font-size:15px' }, '#' + o.id.slice(-4).toUpperCase() + ' · ₹' + o.total),
      h('span', { cls: statusClass }, ST[o.status] || o.status)
    ),
    h('div', { style: 'margin-top:8px;font-weight:600' }, o.items.map(i => i.qty + ' × ' + i.name).join(', ')),
    h('div', { cls: 'mu', style: 'margin-top:6px;display:flex;align-items:center;gap:6px' }, svgIcon('user', 14), o.name + ' · ' + o.phone),
    h('div', { cls: 'mu', style: 'margin-top:4px;display:flex;align-items:center;gap:6px' }, svgIcon('pin', 14), o.address),
    btns && btns.length ? h('div', { cls: 'acts' }, btns) : ''
  );
}

export async function safe(p) {
  try {
    await p;
  } catch (e) {
    console.error(e);
    alert('नहीं हो पाया: ' + (e.code || e.message));
  }
}

export function staffGate(role, title, render) {
  const v = document.getElementById('v');
  const icon = role === 'restaurant' ? 'chef' : 'bike';

  onAuthStateChanged(auth, async u => {
    if (!u || u.isAnonymous) {
      const em = h('input', { type: 'email', placeholder: 'ईमेल पता (Email)' });
      const pw = h('input', { type: 'password', placeholder: 'पासवर्ड (Password)' });
      v.replaceChildren(
        topBanner(icon, title, 'स्टाफ लॉगिन', 'सुरक्षित'),
        h('div', { cls: 'card' },
          h('div', { style: 'font-weight:700;margin-bottom:4px' }, 'खाते में लॉगिन करें'),
          h('div', { cls: 'mu' }, 'अपना रजिस्टर्ड ईमेल और पासवर्ड दर्ज करें'),
          em,
          pw,
          h('div', { cls: 'acts' },
            h('button', {
              style: 'width:100%',
              on: {
                click: () => safe(
                  import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js")
                    .then(m => signInWithEmailAndPassword(auth, em.value.trim(), pw.value))
                )
              }
            }, 'लॉगिन करें')
          )
        )
      );
      return;
    }

    const s = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
      .then(m => getDoc(doc(db, 'staff', u.uid)))
      .catch(() => null);

    if (!s || !s.exists() || s.data().role !== role) {
      v.replaceChildren(
        topBanner(icon, title, 'अनुमति जाँच'),
        h('div', { cls: 'card' },
          h('div', { style: 'font-weight:700' }, 'इस खाते को यह पेज चलाने की अनुमति नहीं है।'),
          h('div', { cls: 'acts' },
            h('button', { cls: 's', on: { click: () => signOut(auth) } }, 'लॉगआउट')
          )
        )
      );
      return;
    }

    v.replaceChildren();
    render(u, v);
  });
}
