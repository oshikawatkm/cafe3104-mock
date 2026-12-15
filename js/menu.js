// Menu page: draw the items, keep the total up to date, and on submit make an
// order and open the demo payment page (in place of BTCPay's).
(() => {
  const form = document.getElementById('order');
  const list = document.getElementById('items');
  const total = document.getElementById('total');
  const pay = document.getElementById('pay');
  const payLabel = pay.querySelector('.pay-label');
  const notice = document.getElementById('notice');

  const MESSAGES = {
    empty: '商品を1つ以上選んでください。',
    invalid: `数量は 0 から ${MAX_QUANTITY} の整数で入力してください。`,
  };

  list.innerHTML = MENU.map((item) => `
    <li class="item" data-id="${escapeHtml(item.id)}" data-price="${item.price}">
      ${item.image
        ? `<img class="item-photo" src="${escapeHtml(item.image)}" alt="" width="72" height="72" loading="lazy" decoding="async">`
        : `<span class="item-photo item-photo-empty" aria-hidden="true">${ICONS.flake}</span>`}
      <div class="item-text">
        <span class="item-name">${escapeHtml(item.name)}</span>
        <span class="item-price">${formatSats(item.price)}<span class="unit">sats</span></span>
      </div>
      <div class="stepper">
        <button type="button" class="step" data-step="-1" aria-label="${escapeHtml(item.name)}を1つ減らす">−</button>
        <input class="qty" type="number" inputmode="numeric" value="0" min="0" max="${MAX_QUANTITY}" step="1"
               aria-label="${escapeHtml(item.name)}の数量">
        <button type="button" class="step" data-step="1" aria-label="${escapeHtml(item.name)}を1つ増やす">＋</button>
      </div>
    </li>`).join('');

  const rows = [...list.querySelectorAll('.item')];

  const quantityOf = (input) => {
    const n = Math.floor(Number(input.value));
    return Number.isFinite(n) ? Math.min(Math.max(n, 0), MAX_QUANTITY) : 0;
  };

  const showNotice = (key) => {
    notice.textContent = MESSAGES[key] || '';
    notice.hidden = !MESSAGES[key];
  };

  const update = () => {
    let sum = 0;
    for (const row of rows) {
      const quantity = quantityOf(row.querySelector('.qty'));
      row.classList.toggle('is-selected', quantity > 0);
      sum += Number(row.dataset.price) * quantity;
    }
    total.firstChild.textContent = formatSats(sum);
    pay.disabled = sum === 0;
  };

  form.addEventListener('click', (event) => {
    const button = event.target.closest('.step');
    if (!button) return;
    const input = button.closest('.item').querySelector('.qty');
    input.value = String(Math.min(Math.max(quantityOf(input) + Number(button.dataset.step), 0), MAX_QUANTITY));
    showNotice(null);
    update();
  });

  form.addEventListener('input', () => {
    showNotice(null);
    update();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const quantities = Object.fromEntries(rows.map((row) => [row.dataset.id, row.querySelector('.qty').value]));
    const result = buildOrder(quantities);
    if (result.error) {
      showNotice(result.error);
      return;
    }
    const now = Date.now();
    const order = {
      id: newOrderId(),
      lines: result.lines,
      total: result.total,
      status: 'New',
      createdAt: now,
      expiresAt: now + INVOICE_MINUTES * 60 * 1000,
    };
    saveOrder(order);
    pay.disabled = true;
    payLabel.textContent = '支払いページを開いています…';
    location.href = `pay.html?order=${encodeURIComponent(order.id)}`;
  });

  // Coming back with the browser's Back button restores the page as it was.
  window.addEventListener('pageshow', () => {
    payLabel.textContent = 'Lightningで払う';
    update();
  });

  update();
})();
