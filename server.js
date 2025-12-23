const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = 3000;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// In-memory state
const rooms = {}; // { roomName: { users: { userId: { username, ws } } } }
const usernames = new Set(); // to prevent duplicate usernames

function broadcastToRoom(roomName, data) {
  if (!rooms[roomName]) return;
  Object.values(rooms[roomName].users).forEach(user => {
    if (user.ws.readyState === WebSocket.OPEN) {
      user.ws.send(JSON.stringify(data));
    }
  });
}

wss.on('connection', (ws) => {
  const userId = uuidv4();
  let currentRoom = null;
  let currentUsername = null;

  ws.on('message', (message) => {
    let parsed;
    try {
      parsed = JSON.parse(message.toString());
    } catch (e) {
      return;
    }

    const { type, payload } = parsed;

    // Handle username registration
    if (type === 'register') {
      const { username } = payload;
      if (!username || typeof username !== 'string') {
        ws.send(JSON.stringify({
          type: 'error',
          payload: { message: 'Invalid username.' }
        }));
        return;
      }
      const trimmed = username.trim();
      if (!trimmed) {
        ws.send(JSON.stringify({
          type: 'error',
          payload: { message: 'Username cannot be empty.' }
        }));
        return;
      }
      if (usernames.has(trimmed)) {
        ws.send(JSON.stringify({
          type: 'error',
          payload: { message: 'Username already in use.' }
        }));
        return;
      }

      currentUsername = trimmed;
      usernames.add(trimmed);

      ws.send(JSON.stringify({
        type: 'registered',
        payload: { username: trimmed }
      }));

      // send available rooms list
      ws.send(JSON.stringify({
        type: 'room_list',
        payload: { rooms: Object.keys(rooms) }
      }));
    }

    // Handle room creation
    if (type === 'create_room') {
      if (!currentUsername) return;
      const { roomName } = payload;
      if (!roomName || !roomName.trim()) {
        ws.send(JSON.stringify({
          type: 'error',
          payload: { message: 'Room name cannot be empty.' }
        }));
        return;
      }
      const trimmedRoom = roomName.trim();
      if (!rooms[trimmedRoom]) {
        rooms[trimmedRoom] = { users: {} };
      }

      // Notify all clients (room list updated)
      const roomNames = Object.keys(rooms);
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'room_list',
            payload: { rooms: roomNames }
          }));
        }
      });
    }

    // Handle joining room
    if (type === 'join_room') {
      if (!currentUsername) return;
      const { roomName } = payload;
      if (!roomName || !roomName.trim()) {
        ws.send(JSON.stringify({
          type: 'error',
          payload: { message: 'Select a valid room.' }
        }));
        return;
      }
      const trimmedRoom = roomName.trim();

      if (!rooms[trimmedRoom]) {
        rooms[trimmedRoom] = { users: {} };
      }

      // Leave previous room if any
      if (currentRoom && rooms[currentRoom]) {
        delete rooms[currentRoom].users[userId];
        broadcastToRoom(currentRoom, {
          type: 'system',
          payload: {
            message: `${currentUsername} left the room.`,
            timestamp: new Date().toISOString()
          }
        });
      }

      currentRoom = trimmedRoom;
      rooms[currentRoom].users[userId] = { username: currentUsername, ws };

      ws.send(JSON.stringify({
        type: 'joined_room',
        payload: { roomName: currentRoom }
      }));

      broadcastToRoom(currentRoom, {
        type: 'system',
        payload: {
          message: `${currentUsername} joined the room.`,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Handle chat messages
    if (type === 'message') {
      if (!currentRoom || !currentUsername) return;
      const { text } = payload;
      if (!text || !text.trim()) {
        ws.send(JSON.stringify({
          type: 'error',
          payload: { message: 'Message cannot be empty.' }
        }));
        return;
      }
      const timestamp = new Date().toISOString();

      broadcastToRoom(currentRoom, {
        type: 'message',
        payload: {
          username: currentUsername,
          text: text,
          timestamp
        }
      });
    }
  });

  ws.on('close', () => {
    if (currentUsername) {
      usernames.delete(currentUsername);
    }
    if (currentRoom && rooms[currentRoom] && rooms[currentRoom].users[userId]) {
      delete rooms[currentRoom].users[userId];
      broadcastToRoom(currentRoom, {
        type: 'system',
        payload: {
          message: `${currentUsername} disconnected.`,
          timestamp: new Date().toISOString()
        }
      });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
