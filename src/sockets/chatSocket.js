const jwt = require('jsonwebtoken');
const activityBus = require('../events/activityBus');
const { env } = require('../config/env');

const attachOptionalSocketUser = (socket) => {
  const authToken = socket.handshake.auth && socket.handshake.auth.token;
  const headerAuth = socket.handshake.headers && socket.handshake.headers.authorization;

  let rawToken = authToken;
  if (!rawToken && headerAuth && headerAuth.startsWith('Bearer ')) {
    rawToken = headerAuth.slice(7).trim();
  }

  if (!rawToken) return;

  try {
    socket.data.user = jwt.verify(rawToken, env.jwtSecret);
  } catch (_err) {
    // Allow unauthenticated sockets for room chat while ignoring invalid optional tokens
  }
};

const resolveRoomInput = (payload, socket) => {
  if (typeof payload === 'string') {
    return {
      room: payload.trim(),
      username: socket.data.user?.username || 'Guest',
    };
  }

  if (payload && typeof payload === 'object') {
    return {
      room: String(payload.room || '').trim(),
      username:
        String(payload.username || '').trim() ||
        socket.data.user?.username ||
        'Guest',
    };
  }

  return { room: '', username: 'Guest' };
};

const registerChatHandlers = (io) => {
  io.on('connection', (socket) => {
    attachOptionalSocketUser(socket);
    console.log(`[socket] Connected: ${socket.id}`);

    socket.on('joinRoom', (payload) => {
      const { room, username } = resolveRoomInput(payload, socket);
      if (!room) return;

      socket.join(room);
      socket.data.username = username;

      activityBus.emit('chat:joined', {
        socketId: socket.id,
        room,
        username,
      });

      socket.to(room).emit('roomNotice', {
        room,
        message: `${username} joined the room`,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('leaveRoom', (payload) => {
      const { room, username } = resolveRoomInput(payload, socket);
      if (!room) return;

      socket.leave(room);
      socket.to(room).emit('roomNotice', {
        room,
        message: `${socket.data.username || username} left the room`,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('chatMessage', (payload) => {
      if (!payload || typeof payload !== 'object') return;

      const room = String(payload.room || '').trim();
      const message = String(payload.message || '').trim();
      const username =
        String(payload.username || '').trim() ||
        socket.data.username ||
        socket.data.user?.username ||
        'Anonymous';

      if (!room || !message) return;

      const outgoing = {
        room,
        username,
        message,
        sentAt: new Date().toISOString(),
      };

      activityBus.emit('chat:message', { room, username });
      io.to(room).emit('chatMessage', outgoing);
    });

    socket.on('typing', (payload) => {
      if (!payload || typeof payload !== 'object') return;

      const room = String(payload.room || '').trim();
      if (!room) return;

      const username =
        String(payload.username || '').trim() ||
        socket.data.username ||
        'Someone';

      socket.to(room).emit('typing', {
        room,
        username,
        isTyping: Boolean(payload.isTyping),
      });
    });

    socket.on('disconnect', (reason) => {
      console.log(`[socket] Disconnected: ${socket.id} (${reason})`);
    });
  });
};

module.exports = { registerChatHandlers };
