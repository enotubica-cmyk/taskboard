'use strict';

/* ============================================================
   provod — клиент v2 (Telegram-style redesign)
   Чистый JS без фреймворков.
   ============================================================ */

const state = {
  token: null,
  me: null,
  chats: new Map(),
  messagesByChat: new Map(),
  activeChatId: null,
  ws: null,
  wsReconnectTimer: null,
  wsReconnectDelay: 1000,
};

const el = {
  authScreen: document.getElementById('auth-screen'),
  mainScreen: document.getElementById('main-screen'),
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  authTabs: document.querySelectorAll('.auth-tab'),
  meUsername: document.getElementById('me-username'),
  meAvatar: document.getElementById('me-avatar'),
  mePresenceDot: document.getElementById('me-presence-dot'),
  logoutBtn: document.getElementById('logout-btn'),
  newChatInput: document.getElementById('new-chat-input'),
  newChatBtn: document.getElementById('new-chat-btn'),
  chatList: document.getElementById('chat-list'),
  dialogEmpty: document.getElementById('dialog-empty'),
  dialogActive: document.getElementById('dialog-active'),
  dialogName: document.getElementById('dialog-name'),
  dialogStatus: document.getElementById('dialog-status'),
  dialogAvatar: document.getElementById('dialog-avatar'),
  messages: document.getElementById('messages'),
  messageForm: document.getElementById('message-form'),
  messageInput: document.getElementById('message-input'),
  connectionBanner: document.getElementById('connection-banner'),
  themeToggle: document.getElementById('theme-toggle'),
  dialogBackBtn: document.getElementById('dialog-back-btn'),
  searchInput: document.getElementById('search-input'),
  composeBtn: document.getElementById('compose-btn'),
  newChatPanel: document.getElementById('new-chat-panel'),
};

// ---- Theme ----

function getTheme() {
  try { return localStorage.getItem('provod_theme') || 'light'; } catch(_) { return 'light'; }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const moonIcon = document.getElementById('theme-icon-moon');
  const sunIcon = document.getElementById('theme-icon-sun');
  if (moonIcon && sunIcon) {
    moonIcon.classList.toggle('is-hidden', theme === 'dark');
    sunIcon.classList.toggle('is-hidden', theme !== 'dark');
  }
  try { localStorage.setItem('provod_theme', theme); } catch(_) {}
}

el.themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

applyTheme(getTheme());

// ---- Session persistence ----

function saveSession(token, me) {
  state.token = token; state.me = me;
  try {
    sessionStorage.setItem('provod_token', token);
    sessionStorage.setItem('provod_me', JSON.stringify(me));
  } catch(_) {}
}

function clearSession() {
  state.token = null; state.me = null;
  try {
    sessionStorage.removeItem('provod_token');
    sessionStorage.removeItem('provod_me');
  } catch(_) {}
}

function restoreSession() {
  try {
    const token = sessionStorage.getItem('provod_token');
    const me = sessionStorage.getItem('provod_me');
    if (token && me) { state.token = token; state.me = JSON.parse(me); return true; }
  } catch(_) {}
  return false;
}

// ---- API ----

async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || 'REQUEST_FAILED');
    err.code = data.error;
    throw err;
  }
  return data;
}

// ---- Avatar helpers ----

const AVATAR_COLORS = 10; // matches avatar-letter-0..9
function avatarColorClass(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return `avatar-letter-${Math.abs(hash) % AVATAR_COLORS}`;
}

function makeAvatar(name, size = 46) {
  const letter = (name || '?').charAt(0).toUpperCase();
  const cls = avatarColorClass(name);
  const el = document.createElement('div');
  el.className = `chat-avatar ${cls}`;
  el.style.width = size + 'px';
  el.style.height = size + 'px';
  el.style.fontSize = (size * 0.4) + 'px';
  el.textContent = letter;
  return el;
}

// ---- Auth UI ----

el.authTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    el.authTabs.forEach((t) => t.classList.remove('is-active'));
    tab.classList.add('is-active');
    const target = tab.dataset.tab;
    el.loginForm.classList.toggle('is-hidden', target !== 'login');
    el.registerForm.classList.toggle('is-hidden', target !== 'register');
  });
});

function showFormError(formName, message) {
  const node = document.querySelector(`.form-error[data-for="${formName}"]`);
  if (node) node.textContent = message || '';
}

el.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  showFormError('login', '');
  const fd = new FormData(e.target);
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const data = await api('/api/auth/login', { method: 'POST', body: { username: fd.get('username').trim(), password: fd.get('password') } });
    saveSession(data.token, data.user);
    enterApp();
  } catch(err) {
    showFormError('login', err.message || 'Не удалось войти');
    btn.disabled = false;
  }
});

el.registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  showFormError('register', '');
  const fd = new FormData(e.target);
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const data = await api('/api/auth/register', { method: 'POST', body: { username: fd.get('username').trim(), password: fd.get('password') } });
    saveSession(data.token, data.user);
    enterApp();
  } catch(err) {
    showFormError('register', err.message || 'Не удалось зарегистрироваться');
    btn.disabled = false;
  }
});

el.logoutBtn.addEventListener('click', () => {
  if (state.ws) state.ws.close();
  clearSession();
  state.chats.clear();
  state.messagesByChat.clear();
  state.activeChatId = null;
  el.mainScreen.classList.add('is-hidden');
  el.authScreen.classList.remove('is-hidden');
});

// ---- Compose toggle ----
el.composeBtn.addEventListener('click', () => {
  el.newChatPanel.style.display = el.newChatPanel.style.display === 'none' ? '' : 'none';
  if (el.newChatPanel.style.display !== 'none') el.newChatInput.focus();
});

// ---- Back button (mobile) ----
el.dialogBackBtn.addEventListener('click', () => {
  el.mainScreen.classList.remove('has-active-chat');
  state.activeChatId = null;
});

// ---- App entry ----

async function enterApp() {
  el.authScreen.classList.add('is-hidden');
  el.mainScreen.classList.remove('is-hidden');
  el.meUsername.textContent = state.me.username;
  // Me avatar
  el.meAvatar.textContent = state.me.username.charAt(0).toUpperCase();
  el.meAvatar.className = `me-avatar ${avatarColorClass(state.me.username)}`;

  await loadChats();
  connectWebSocket();
}

async function loadChats() {
  const data = await api('/api/chats');
  state.chats.clear();
  data.chats.forEach((chat) => state.chats.set(chat.id, chat));
  renderChatList();
}

// ---- Search filter ----

el.searchInput.addEventListener('input', () => {
  const q = el.searchInput.value.trim().toLowerCase();
  document.querySelectorAll('.chat-item').forEach((item) => {
    const name = item.dataset.chatName || '';
    item.style.display = !q || name.includes(q) ? '' : 'none';
  });
});

// ---- Chat list rendering ----

function formatTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const yesterday = new Date(now); yesterday.setDate(now.getDate()-1);
  if (d.toDateString() === yesterday.toDateString()) return 'вчера';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function renderChatList() {
  const chats = [...state.chats.values()].sort((a, b) => {
    const aTime = a.lastMessage ? a.lastMessage.createdAt : a.createdAt;
    const bTime = b.lastMessage ? b.lastMessage.createdAt : b.createdAt;
    return bTime - aTime;
  });

  if (chats.length === 0) {
    el.chatList.innerHTML = '<p class="chat-list-empty">Нет чатов — введите username выше, чтобы начать переписку.</p>';
    return;
  }

  el.chatList.innerHTML = '';
  chats.forEach((chat) => el.chatList.appendChild(renderChatItem(chat)));
}

function renderChatItem(chat) {
  const item = document.createElement('button');
  item.className = 'chat-item';
  item.dataset.chatId = chat.id;
  item.dataset.chatName = (chat.title || '').toLowerCase();
  if (chat.id === state.activeChatId) item.classList.add('is-active');

  const initial = (chat.title || '?').charAt(0).toUpperCase();
  const colorClass = avatarColorClass(chat.title || '');
  const otherMember = chat.members.find((m) => m.id !== state.me.id);
  const isOnline = otherMember ? presenceMap.get(otherMember.id) === 'online' : false;

  let previewText = 'Нет сообщений';
  if (chat.lastMessage) {
    const prefix = chat.lastMessage.senderId === state.me.id ? 'Вы: ' : '';
    previewText = prefix + chat.lastMessage.text;
  }

  const timeStr = chat.lastMessage ? formatTime(chat.lastMessage.createdAt) : '';

  item.innerHTML = `
    <div class="chat-avatar ${colorClass}">
      ${escapeHtml(initial)}
      <div class="presence-pip ${isOnline ? 'is-online' : ''}"></div>
    </div>
    <div class="chat-body">
      <div class="chat-row-top">
        <span class="chat-name">${escapeHtml(chat.title || '?')}</span>
        <span class="chat-time">${timeStr}</span>
      </div>
      <div class="chat-row-bottom">
        <span class="chat-preview">${escapeHtml(previewText)}</span>
      </div>
    </div>
  `;

  item.addEventListener('click', () => openChat(chat.id));
  return item;
}

function updateChatItemPresence(userId, status) {
  for (const chat of state.chats.values()) {
    if (chat.members.some((m) => m.id === userId)) {
      const node = el.chatList.querySelector(`[data-chat-id="${chat.id}"] .presence-pip`);
      if (node) node.classList.toggle('is-online', status === 'online');
      if (chat.id === state.activeChatId) renderDialogHeader(chat);
    }
  }
}

// ---- Dialog ----

async function openChat(chatId) {
  state.activeChatId = chatId;
  el.mainScreen.classList.add('has-active-chat');

  el.chatList.querySelectorAll('.chat-item').forEach((node) => {
    node.classList.toggle('is-active', node.dataset.chatId === chatId);
  });

  const chat = state.chats.get(chatId);
  el.dialogEmpty.classList.add('is-hidden');
  el.dialogActive.classList.remove('is-hidden');
  renderDialogHeader(chat);

  if (!state.messagesByChat.has(chatId)) {
    const data = await api(`/api/chats/${encodeURIComponent(chatId)}/messages`);
    state.messagesByChat.set(chatId, data.messages);
  }

  renderMessages(chatId);
  el.messageInput.focus();
  sendWs({ type: 'mark_read', chatId });
}

function renderDialogHeader(chat) {
  el.dialogName.textContent = chat.title || '?';
  // Avatar in header
  const letter = (chat.title || '?').charAt(0).toUpperCase();
  el.dialogAvatar.textContent = letter;
  el.dialogAvatar.className = `dialog-header-avatar ${avatarColorClass(chat.title || '')}`;
  // Status
  const otherMember = chat.members.find((m) => m.id !== state.me.id);
  const isOnline = otherMember ? presenceMap.get(otherMember.id) === 'online' : false;
  if (chat.isGroup) {
    el.dialogStatus.textContent = `${chat.members.length} участника`;
    el.dialogStatus.className = 'dialog-header-status';
  } else {
    el.dialogStatus.textContent = isOnline ? 'в сети' : 'не в сети';
    el.dialogStatus.className = `dialog-header-status ${isOnline ? 'is-online' : ''}`;
  }
}

// ---- Messages rendering ----

function renderMessages(chatId) {
  const messages = state.messagesByChat.get(chatId) || [];
  el.messages.innerHTML = '';
  let lastDate = null;
  messages.forEach((msg, i) => {
    const msgDate = new Date(msg.createdAt).toDateString();
    if (msgDate !== lastDate) {
      lastDate = msgDate;
      el.messages.appendChild(makeDateDivider(msg.createdAt));
    }
    el.messages.appendChild(renderMessageRow(msg, messages[i-1]));
  });
  scrollMessagesToBottom();
}

function makeDateDivider(ts) {
  const d = new Date(ts);
  const now = new Date();
  let label;
  if (d.toDateString() === now.toDateString()) label = 'Сегодня';
  else {
    const yesterday = new Date(now); yesterday.setDate(now.getDate()-1);
    label = d.toDateString() === yesterday.toDateString()
      ? 'Вчера'
      : d.toLocaleDateString('ru', { day: 'numeric', month: 'long', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  }
  const div = document.createElement('div');
  div.className = 'date-divider';
  div.innerHTML = `<span class="date-divider-label">${label}</span>`;
  return div;
}

function renderMessageRow(msg, prevMsg) {
  const row = document.createElement('div');
  row.className = 'msg-row';
  row.dataset.msgId = msg.id || msg.clientTempId;

  const isMine = msg.senderId === state.me.id;
  if (isMine) row.classList.add('is-mine');
  if (msg.pending) row.classList.add('is-pending');

  const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Status icon (for my messages)
  let statusHtml = '';
  if (isMine) {
    const isRead = msg.status === 'read';
    const isDelivered = msg.status === 'delivered' || isRead;
    const icon = isRead
      ? `<svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5.5L5.5 10L15 1"/><path d="M5 5.5L9.5 10"/></svg>`
      : isDelivered
        ? `<svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5L5 9L13 1"/></svg>`
        : `<svg width="14" height="10" viewBox="0 0 14 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5L5 9L13 1" stroke-dasharray="2 2"/></svg>`;
    statusHtml = `<span class="msg-status-icon ${isRead ? 'is-read' : ''}">${icon}</span>`;
  }

  row.innerHTML = `
    <div class="msg-bubble">
      <span class="msg-text">${escapeHtml(msg.text)}</span>
      <div class="msg-meta">
        <span class="msg-time">${time}</span>
        ${statusHtml}
      </div>
    </div>
  `;

  return row;
}

function scrollMessagesToBottom() {
  el.messages.scrollTop = el.messages.scrollHeight;
}

// ---- Sending messages ----

el.messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendMessage();
});

// Enter to send, Shift+Enter for newline
el.messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

function sendMessage() {
  const text = el.messageInput.value.trim();
  if (!text || !state.activeChatId) return;

  const clientTempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const optimisticMsg = {
    id: null, clientTempId,
    chatId: state.activeChatId,
    senderId: state.me.id,
    text, createdAt: Date.now(),
    status: 'sent', pending: true,
  };

  const list = state.messagesByChat.get(state.activeChatId) || [];
  const prevMsg = list[list.length - 1] || null;
  list.push(optimisticMsg);
  state.messagesByChat.set(state.activeChatId, list);

  // Add date divider if needed
  if (!prevMsg || new Date(prevMsg.createdAt).toDateString() !== new Date(optimisticMsg.createdAt).toDateString()) {
    el.messages.appendChild(makeDateDivider(optimisticMsg.createdAt));
  }
  el.messages.appendChild(renderMessageRow(optimisticMsg, prevMsg));
  scrollMessagesToBottom();

  el.messageInput.value = '';

  sendWs({ type: 'send_message', chatId: state.activeChatId, text, clientTempId });
}

// ---- New direct chat ----

el.newChatBtn.addEventListener('click', startDirectChat);
el.newChatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') startDirectChat(); });

async function startDirectChat() {
  showFormError('newchat', '');
  const username = el.newChatInput.value.trim();
  if (!username) return;
  try {
    const data = await api('/api/chats/direct', { method: 'POST', body: { username } });
    state.chats.set(data.chat.id, data.chat);
    renderChatList();
    el.newChatInput.value = '';
    el.newChatPanel.style.display = 'none';
    openChat(data.chat.id);
  } catch(err) {
    const messages = { USER_NOT_FOUND: 'Пользователь не найден', CANNOT_CHAT_SELF: 'Нельзя написать самому себе' };
    showFormError('newchat', messages[err.code] || 'Не удалось создать чат');
  }
}

// ---- WebSocket ----

const presenceMap = new Map();

function connectWebSocket() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}/?token=${encodeURIComponent(state.token)}`);
  state.ws = ws;

  ws.addEventListener('open', () => {
    state.wsReconnectDelay = 1000;
    hideConnectionBanner();
  });

  ws.addEventListener('message', (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch(_) { return; }
    handleWsEvent(msg);
  });

  ws.addEventListener('close', () => { showConnectionBanner(); scheduleReconnect(); });
  ws.addEventListener('error', () => ws.close());
}

function scheduleReconnect() {
  if (state.wsReconnectTimer) return;
  state.wsReconnectTimer = setTimeout(() => {
    state.wsReconnectTimer = null;
    if (state.token) connectWebSocket();
  }, state.wsReconnectDelay);
  state.wsReconnectDelay = Math.min(state.wsReconnectDelay * 1.6, 15000);
}

function sendWs(payload) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(payload));
  }
}

function showConnectionBanner() { el.connectionBanner.classList.remove('is-hidden'); }
function hideConnectionBanner() { el.connectionBanner.classList.add('is-hidden'); }

function handleWsEvent(msg) {
  switch (msg.type) {
    case 'message_ack':
      replaceOptimisticMessage(msg.message, msg.clientTempId);
      bumpChatPreview(msg.message);
      break;
    case 'new_message':
      appendIncomingMessage(msg.message);
      bumpChatPreview(msg.message);
      if (msg.message.chatId === state.activeChatId) {
        sendWs({ type: 'mark_read', chatId: msg.message.chatId });
      }
      break;
    case 'message_status':
      updateMessageStatus(msg.messageId, msg.status);
      break;
    case 'messages_read':
      msg.messageIds.forEach((id) => updateMessageStatus(id, 'read'));
      break;
    case 'presence':
      presenceMap.set(msg.userId, msg.status);
      updateChatItemPresence(msg.userId, msg.status);
      break;
    case 'error':
      console.error('WS error:', msg.error);
      break;
  }
}

function replaceOptimisticMessage(serverMsg, clientTempId) {
  const list = state.messagesByChat.get(serverMsg.chatId);
  if (!list) return;
  const idx = list.findIndex((m) => m.clientTempId === clientTempId);
  if (idx !== -1) list[idx] = serverMsg; else list.push(serverMsg);

  if (serverMsg.chatId === state.activeChatId) {
    const row = el.messages.querySelector(`[data-msg-id="${clientTempId}"]`);
    if (row) row.replaceWith(renderMessageRow(serverMsg, null));
  }
}

function appendIncomingMessage(msg) {
  const list = state.messagesByChat.get(msg.chatId) || [];
  const prevMsg = list[list.length - 1] || null;
  list.push(msg);
  state.messagesByChat.set(msg.chatId, list);

  if (msg.chatId === state.activeChatId) {
    if (!prevMsg || new Date(prevMsg.createdAt).toDateString() !== new Date(msg.createdAt).toDateString()) {
      el.messages.appendChild(makeDateDivider(msg.createdAt));
    }
    el.messages.appendChild(renderMessageRow(msg, prevMsg));
    scrollMessagesToBottom();
  }
}

function updateMessageStatus(messageId, status) {
  for (const list of state.messagesByChat.values()) {
    const m = list.find((x) => x.id === messageId);
    if (m) {
      m.status = status;
      if (m.chatId === state.activeChatId) {
        const row = el.messages.querySelector(`[data-msg-id="${messageId}"]`);
        if (row) row.replaceWith(renderMessageRow(m, null));
      }
    }
  }
}

function bumpChatPreview(message) {
  const chat = state.chats.get(message.chatId);
  if (!chat) return;
  chat.lastMessage = message;
  renderChatList();
  // Restore active state
  if (state.activeChatId) {
    const activeItem = el.chatList.querySelector(`[data-chat-id="${state.activeChatId}"]`);
    if (activeItem) activeItem.classList.add('is-active');
  }
}

// ---- Utils ----

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Bootstrap ----

(async function bootstrap() {
  if (restoreSession()) {
    try {
      await api('/api/me');
      enterApp();
      return;
    } catch(_) { clearSession(); }
  }
  el.authScreen.classList.remove('is-hidden');
})();
