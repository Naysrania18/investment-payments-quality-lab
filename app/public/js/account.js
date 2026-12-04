import { api, formatCents, requireLogin } from './common.js';

requireLogin();
const list = document.getElementById('accounts');
const errorEl = document.getElementById('error');

const { ok, body } = await api('/accounts');
if (!ok) {
  errorEl.textContent = body.message ?? 'Could not load accounts';
  errorEl.hidden = false;
} else {
  for (const account of body) {
    const card = document.createElement('div');
    card.className = 'account';
    card.dataset.testid = `account-${account.id}`;
    card.innerHTML = '<div class="name"></div><div class="balance"></div>';
    card.querySelector('.name').textContent = account.name;
    const balance = card.querySelector('.balance');
    balance.dataset.testid = `balance-${account.id}`;
    balance.textContent = formatCents(account.balanceCents);
    list.append(card);
  }
}

document.getElementById('logout').addEventListener('click', () => {
  localStorage.removeItem('token');
  location.href = '/login.html';
});
