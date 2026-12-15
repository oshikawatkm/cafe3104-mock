// Demo payment page, standing in for BTCPay's checkout. The "QR" is a
// decorative pattern, not a Lightning invoice: nothing here can be paid.
(() => {
  const page = document.getElementById('page');
  const order = loadOrderFromUrl();
  const doneUrl = (id) => `done.html?order=${encodeURIComponent(id)}`;

  const message = ({ title, text }) => {
    page.innerHTML = `
      <section class="status">
        <span class="status-mark status-mark-pending">${ICONS.flake}</span>
        <h1>${escapeHtml(title)}</h1>
        <p class="status-text">${escapeHtml(text)}</p>
        <div class="actions"><a class="button" href="./">メニューに戻る</a></div>
      </section>`;
  };

  if (!order) {
    message({ title: '注文が見つかりません', text: 'メニューからもう一度注文してください。' });
    return;
  }
  if (order.status === 'Settled') {
    location.replace(doneUrl(order.id));
    return;
  }
  if (order.status === 'Expired') {
    message({ title: 'この請求書は期限切れです', text: 'メニューからもう一度注文してください。' });
    return;
  }

  const itemDesc = order.lines.map((line) => `${line.name} × ${line.quantity}`).join(', ');
  page.innerHTML = `
    <section class="checkout">
      <p class="checkout-store">cafe3104</p>
      <p class="checkout-desc">${escapeHtml(itemDesc)}</p>
      <p class="checkout-amount">${formatSats(order.total)}<span class="unit">sats</span></p>
      <div class="qr">
        <canvas id="qr" width="232" height="232" role="img" aria-label="デモ用の模様。支払いには使えません"></canvas>
        <span class="qr-badge">${ICONS.bolt}</span>
        <span class="qr-demo">DEMO</span>
      </div>
      <p class="checkout-note">デモ用の模様です。ウォレットで読み取っても支払えません。</p>
      <p class="checkout-timer">お支払いの期限まで <span id="timer">--:--</span></p>
      <button id="simulate" class="pay" type="button">${ICONS.bolt}<span class="pay-label">デモで支払う</span></button>
      <a class="back" href="./">注文をやめてメニューに戻る</a>
    </section>`;

  drawPattern(document.getElementById('qr'), order.id);

  const timer = document.getElementById('timer');
  const tick = () => {
    const left = Math.max(0, order.expiresAt - Date.now());
    const minutes = String(Math.floor(left / 60000)).padStart(2, '0');
    const seconds = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
    timer.textContent = `${minutes}:${seconds}`;
    if (left === 0) {
      clearInterval(interval);
      order.status = 'Expired';
      saveOrder(order);
      message({ title: 'この請求書は期限切れです', text: 'メニューからもう一度注文してください。' });
    }
  };
  const interval = setInterval(tick, 1000);
  tick();

  const button = document.getElementById('simulate');
  button.addEventListener('click', () => {
    clearInterval(interval);
    button.disabled = true;
    button.querySelector('.pay-label').textContent = '支払いを確認しています…';
    // Pretend the payment arrives, then come back like BTCPay's redirect.
    setTimeout(() => {
      order.status = 'Settled';
      order.paidAt = Date.now();
      saveOrder(order);
      page.innerHTML = `
        <section class="status">
          <span class="status-mark">${ICONS.check}</span>
          <h1>お支払いを確認しました</h1>
          <p class="status-text">お店の画面に戻ります…</p>
        </section>`;
      setTimeout(() => location.replace(doneUrl(order.id)), 1200);
    }, 900);
  });

  // A QR-like pattern seeded by the order id: three finder squares and noise.
  // It carries no data and does not decode.
  function drawPattern(canvas, seed) {
    const size = 29;
    const ctx = canvas.getContext('2d');
    const cell = canvas.width / size;
    let state = [...seed].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
    const random = () => {
      state ^= state << 13; state >>>= 0;
      state ^= state >>> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    };
    const inFinder = (x, y) => [[0, 0], [size - 7, 0], [0, size - 7]]
      .some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0b0b0c';
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!inFinder(x, y) && random() < 0.48) ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    for (const [fx, fy] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
      ctx.fillRect(fx * cell, fy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = '#fff';
      ctx.fillRect((fx + 1) * cell, (fy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = '#0b0b0c';
      ctx.fillRect((fx + 2) * cell, (fy + 2) * cell, 3 * cell, 3 * cell);
    }
  }
})();
