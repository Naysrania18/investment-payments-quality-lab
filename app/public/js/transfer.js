import { api, dollarsToCents, requireLogin } from './common.js';

requireLogin();
const form = document.getElementById('transfer-form');
const fromSelect = document.getElementById('from');
const submit = form.querySelector('button');
const errorEl = document.getElementById('error');
const statusLine = document.getElementById('status-line');
const statusEl = document.getElementById('status');

const accounts = await api('/accounts');
for (const a of accounts.body) fromSelect.add(new Option(a.name, a.id));

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}

// Poll until the transfer is PAID (the server flips PENDING -> PAID after ~2s).
async function watchStatus(transferId) {
  for (;;) {
    const { ok, body } = await api(`/transfers/${transferId}`);
    if (!ok) return showError('Could not load transfer status');
    statusEl.textContent = body.status === 'PAID' ? 'Paid' : 'Pending';
    statusEl.className = body.status === 'PAID' ? 'paid' : 'pending';
    if (body.status === 'PAID') return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  const amountCents = dollarsToCents(form.amount.value);
  if (amountCents === null || amountCents <= 0) return showError('Enter a valid amount like 25.00');

  submit.disabled = true;
  submit.textContent = 'Sending...';
  // A new Idempotency-Key per submit. A retry of the SAME submit would reuse it.
  const { ok, body } = await api('/transfers', {
    method: 'POST',
    headers: { 'Idempotency-Key': crypto.randomUUID() },
    body: JSON.stringify({ fromAccountId: fromSelect.value, toAccountId: form.to.value.trim(), amountCents }),
  });
  submit.disabled = false;
  submit.textContent = 'Send transfer';
  if (!ok) return showError(`Transfer failed: ${body.message ?? 'unexpected error'}`);

  statusLine.hidden = false;
  statusEl.textContent = 'Pending';
  statusEl.className = 'pending';
  await watchStatus(body.id);
});
