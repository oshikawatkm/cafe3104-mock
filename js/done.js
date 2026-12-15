// Done page. As in the real register, "thank you" appears only when the
// order is Settled; anything else shows "not confirmed yet".
(() => {
  const page = document.getElementById('page');

  const render = () => {
    const order = loadOrderFromUrl();

    if (order && order.status === 'Settled') {
      document.title = 'ご注文ありがとうございました | cafe3104（デモ）';
      const rows = order.lines.map((line) => `
        <li><span>${escapeHtml(line.name)}<span class="times">× ${line.quantity}</span></span><span>${formatSats(line.subtotal)}<span class="unit">sats</span></span></li>`).join('');
      page.innerHTML = `
        <figure class="hero hero-tall">
          <img src="images/bitcoin-base.webp" alt="Tokyo Bitcoin Base の像とビットコインの壁画、cafe3104 のカップ" style="object-position: 50% 62%" fetchpriority="high">
          <div class="snow snow-light" aria-hidden="true"></div>
        </figure>
        <section class="status">
          <span class="status-mark">${ICONS.check}</span>
          <h1>ご注文ありがとうございました</h1>
          <div class="ticket">
            <p class="ticket-label">注文番号</p>
            <p class="ticket-id">${escapeHtml(order.id)}</p>
          </div>
          <ul class="receipt">${rows}
            <li class="receipt-total"><span>合計</span><span>${formatSats(order.total)}<span class="unit">sats</span></span></li>
          </ul>
          <a class="back" href="./">メニューに戻る</a>
        </section>`;
      return true;
    }

    const waiting = Boolean(order && order.status === 'New');
    document.title = 'お支払いの確認 | cafe3104（デモ）';
    page.innerHTML = `
      <section class="status">
        <span class="status-mark status-mark-pending">${waiting
          ? '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>'
          : ICONS.flake}</span>
        <h1>まだ支払いが確認できません</h1>
        <p class="status-text">${waiting
          ? 'お支払いが済んでいれば、数秒でこの画面が切り替わります。'
          : 'この注文の支払いは確認できませんでした。'}</p>
        <div class="actions">
          ${waiting ? `<a class="button" href="pay.html?order=${encodeURIComponent(order.id)}">支払いページに戻る</a>` : ''}
          <a class="back" href="./">メニューに戻る</a>
        </div>
      </section>`;
    return !waiting;
  };

  // While the order is unpaid, look again every 3 seconds.
  if (!render()) {
    const interval = setInterval(() => {
      if (render()) clearInterval(interval);
    }, 3000);
  }
})();
