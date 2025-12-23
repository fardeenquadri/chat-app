// Redirect to login if no username
const savedUsername = sessionStorage.getItem('chat_username');
if (!savedUsername) {
  window.location.href = 'login.html';
}

const displayUsernameEl = document.getElementById('display-username');
const logoutBtn = document.getElementById('logout-btn');
const roomListEl = document.getElementById('room-list');
const createRoomForm = document.getElementById('create-room-form');
const newRoomNameInput = document.getElementById('new-room-name');
const messagesEl = document.getElementById('messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const currentRoomNameEl = document.getElementById('current-room-name');

displayUsernameEl.textContent = savedUsername;

let currentRoom = null;
let ws = null;

function connectWebSocket() {
  // For local dev
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const wsUrl = `${protocol}://${window.location.host}`;
  ws = new WebSocket(wsUrl);

  ws.addEventListener('open', () => {
    // Register username with server
    ws.send(JSON.stringify({
      type: 'register',
      payload: { username: savedUsername }
    }));
  });

  ws.addEventListener('message', (event) => {
    let data;
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }
    const { type, payload } = data;

    if (type === 'registered') {
      // Successfully registered
    }

    if (type === 'error') {
      addSystemMessage(payload.message);
    }

    if (type === 'room_list') {
      renderRoomList(payload.rooms);
    }

    if (type === 'joined_room') {
      currentRoom = payload.roomName;
      currentRoomNameEl.textContent = currentRoom;
      clearMessages();
      highlightActiveRoom(currentRoom);
      addSystemMessage(`Joined room: ${currentRoom}`);
    }

    if (type === 'system') {
      addSystemMessage(payload.message, payload.timestamp);
    }

    if (type === 'message') {
      addChatMessage(payload.username, payload.text, payload.timestamp);
    }
  });

  ws.addEventListener('close', () => {
    addSystemMessage('Disconnected from server.');
  });
}

function renderRoomList(rooms) {
  roomListEl.innerHTML = '';
  rooms.forEach(roomName => {
    const li = document.createElement('li');
    li.textContent = roomName;
    if (roomName === currentRoom) {
      li.classList.add('active');
    }
    li.addEventListener('click', () => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({
        type: 'join_room',
        payload: { roomName }
      }));
    });
    roomListEl.appendChild(li);
  });
}

function highlightActiveRoom(roomName) {
  const items = roomListEl.querySelectorAll('li');
  items.forEach(li => {
    if (li.textContent === roomName) {
      li.classList.add('active');
    } else {
      li.classList.remove('active');
    }
  });
}

function clearMessages() {
  messagesEl.innerHTML = '';
}

function addSystemMessage(message, timestamp) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message', 'system');

  const meta = document.createElement('div');
  meta.classList.add('meta');
  meta.textContent = timestamp ? new Date(timestamp).toLocaleTimeString() : '';

  const text = document.createElement('div');
  text.classList.add('text');
  text.textContent = message;

  wrapper.appendChild(meta);
  wrapper.appendChild(text);
  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function formatMessageText(text) {
  // basic formatting: *bold*, _italic_, links starting with http
  let safe = text.replace(/&/g, '&amp;')
                 .replace(/</g, '&lt;')
                 .replace(/>/g, '&gt;/');

  // bold
  safe = safe.replace(/\*(.+?)\*/g, '<strong>$1</strong>');
  // italics
  safe = safe.replace(/_(.+?)_/g, '<em>$1</em>');
  // links
  safe = safe.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');

  return safe;
}

function addChatMessage(username, text, timestamp) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message');
  if (username === savedUsername) {
    wrapper.classList.add('self');
  }

  const meta = document.createElement('div');
  meta.classList.add('meta');
  meta.textContent = `${username} • ${new Date(timestamp).toLocaleTimeString()}`;

  const textDiv = document.createElement('div');
  textDiv.classList.add('text');
  textDiv.innerHTML = formatMessageText(text);

  wrapper.appendChild(meta);
  wrapper.appendChild(textDiv);
  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Event handlers
createRoomForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  const roomName = newRoomNameInput.value.trim();
  if (!roomName) return;
  ws.send(JSON.stringify({
    type: 'create_room',
    payload: { roomName }
  }));
  newRoomNameInput.value = '';
});

messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  if (!currentRoom) {
    addSystemMessage('Please select a room first.');
    return;
  }
  const text = messageInput.value;
  if (!text.trim()) return;

  ws.send(JSON.stringify({
    type: 'message',
    payload: { text }
  }));
  messageInput.value = '';
});

logoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('chat_username');
  window.location.href = 'login.html';
});

// start
connectWebSocket();
