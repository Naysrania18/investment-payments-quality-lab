import { api } from './common.js';

const form = document.getElementById('login-form');
const errorEl = document.getElementById('error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  const { ok, body } = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: form.username.value, password: form.password.value }),
  });
  if (!ok) {
    errorEl.textContent = body.message ?? 'Login failed';
    errorEl.hidden = false;
    return;
  }
  localStorage.setItem('token', body.token); // demo only; a real app would use an httpOnly cookie
  location.href = '/account.html';
});
