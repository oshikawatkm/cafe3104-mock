// Shared by every page of the mock. There is no server: orders live in this
// tab's sessionStorage, and no payment ever happens.

const MENU = [
  { id: 'pulled-pork', name: 'プルドポーク', price: 3000, image: 'images/pulled-pork.webp' },
  { id: 'gateau-chocolat', name: '米粉のガトーショコラ', price: 2000 },
  { id: 'coffee', name: 'コーヒー', price: 1000, image: 'images/coffee.webp' },
];

const MAX_QUANTITY = 20;
const INVOICE_MINUTES = 15;

const ICONS = {
  bolt: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4.5 13.5H11L10 22l9.5-12H13l.5-8Z" fill="currentColor"/></svg>',
  flake: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7"/><path d="m9 3.5 3 2.5 3-2.5M9 20.5l3-2.5 3 2.5M3.6 10.3l3.7.9L6.5 7.4M17.5 16.6l.8 3.8M20.4 10.3l-3.7.9.8-3.8M3.6 13.7l3.7-.9-.8 3.8"/></svg>',
  check: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
};

const formatSats = (n) => Number(n).toLocaleString('ja-JP');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Same rules as the real register: quantities are whole numbers 0..20, and
// the amount is computed from MENU, never taken from the page.
function buildOrder(quantities) {
  const lines = [];
  for (const item of MENU) {
    const text = String(quantities[item.id] ?? '').trim();
    if (text === '') continue;
    if (!/^\d{1,3}$/.test(text)) return { error: 'invalid' };
    const quantity = Number(text);
    if (quantity > MAX_QUANTITY) return { error: 'invalid' };
    if (quantity === 0) continue;
    lines.push({ id: item.id, name: item.name, price: item.price, quantity, subtotal: item.price * quantity });
  }
  if (lines.length === 0) return { error: 'empty' };
  return { lines, total: lines.reduce((sum, line) => sum + line.subtotal, 0) };
}

// e.g. C261215-7K2Q: date in Japan time plus four random characters.
function newOrderId() {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: '2-digit', month: '2-digit', day: '2-digit',
  }).format(new Date()).replaceAll('-', '');
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const random = crypto.getRandomValues(new Uint32Array(4));
  let suffix = '';
  for (const n of random) suffix += alphabet[n % alphabet.length];
  return `C${date}-${suffix}`;
}

const ORDER_ID = /^C\d{6}-[2-9A-HJ-NP-Z]{4}$/;
const storageKey = (id) => `cafe3104-mock.order.${id}`;

function saveOrder(order) {
  sessionStorage.setItem(storageKey(order.id), JSON.stringify(order));
}

// Reads ?order=… and returns the stored order, or null.
function loadOrderFromUrl() {
  const id = new URLSearchParams(location.search).get('order') || '';
  if (!ORDER_ID.test(id)) return null;
  try {
    const order = JSON.parse(sessionStorage.getItem(storageKey(id)) || 'null');
    if (!order) return null;
    // An unpaid invoice expires, as on BTCPay.
    if (order.status === 'New' && Date.now() > order.expiresAt) {
      order.status = 'Expired';
      saveOrder(order);
    }
    return order;
  } catch {
    return null;
  }
}
