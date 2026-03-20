const { v4: uuidv4 } = require('uuid');
const matchmaker = require('./matchmaker');
const rateLimiter = require('./rateLimiter');
const db = require('./db');

/**
 * Persist a session row (upsert on socket_id).
 */
async function upsertSession(socketId, fields = {}) {
  const { status = 'idle', roomId = null, partnerId = null } = fields;
  await db.query(
    `INSERT INTO sessions (id, socket_id, status, room_id, partner_id)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (socket_id)
     DO UPDATE SET status = $3, room_id = $4, partner_id = $5`,
    [uuidv4(), socketId, status, roomId, partnerId]
  );
}

async function persistMessage(roomId, senderId, content) {
  await db.query(
    `INSERT INTO messages (id, room_id, sender_id, content) VALUES ($1, $2, $3, $4)`,
    [uuidv4(), roomId, senderId, content]
  );
}

async function deleteSession(socketId) {
  await db.query(`DELETE FROM sessions WHERE socket_id = $1`, [socketId]);
}

module.exports = function registerHandlers(io, socket) {
  console.log(`[+] connected: ${socket.id}`);

  // Persist initial session
  upsertSession(socket.id, { status: 'idle' }).catch(console.error);

  // ─── join_queue ───────────────────────────────────────────────────────────
  socket.on('join_queue', async () => {
    // Prevent double-queuing if already in a room
    const existingRoom = matchmaker.getRoomId(socket.id);
    if (existingRoom) {
      socket.emit('error_event', { message: 'Already in a chat. Skip first.' });
      return;
    }

    const match = matchmaker.tryMatch(socket.id);

    if (match) {
      const { roomId, partnerId } = match;
      const partnerSocket = io.sockets.sockets.get(partnerId);

      // Both join the Socket.IO room
      socket.join(roomId);
      if (partnerSocket) partnerSocket.join(roomId);

      // Notify both
      socket.emit('matched', { roomId });
      if (partnerSocket) partnerSocket.emit('matched', { roomId });

      // Persist
      await upsertSession(socket.id, { status: 'chatting', roomId, partnerId }).catch(console.error);
      await upsertSession(partnerId, { status: 'chatting', roomId, partnerId: socket.id }).catch(console.error);

      console.log(`[match] ${socket.id} <-> ${partnerId} in ${roomId}`);
    } else {
      socket.emit('waiting');
      await upsertSession(socket.id, { status: 'waiting' }).catch(console.error);
      console.log(`[queue] ${socket.id} is waiting (queue size: ${matchmaker.queueSize()})`);
    }
  });

  // ─── send_message ──────────────────────────────────────────────────────────
  socket.on('send_message', async ({ content }) => {
    // Length check
    const lengthCheck = rateLimiter.checkLength(content);
    if (!lengthCheck.valid) {
      socket.emit('message_error', { reason: lengthCheck.reason, maxLength: lengthCheck.maxLength });
      return;
    }

    // Rate limit check
    const rateCheck = rateLimiter.checkRateLimit(socket.id);
    if (!rateCheck.allowed) {
      socket.emit('message_error', { reason: 'rate_limit', retryAfter: rateCheck.retryAfter });
      return;
    }

    const roomId = matchmaker.getRoomId(socket.id);
    if (!roomId) {
      socket.emit('message_error', { reason: 'not_in_chat' });
      return;
    }

    const messageId = uuidv4();
    const timestamp = new Date().toISOString();

    // Send to partner only (sender already knows what they typed)
    socket.to(roomId).emit('receive_message', {
      id: messageId,
      content: lengthCheck.content,
      timestamp,
      isMine: false,
    });

    // Echo back to sender with id/timestamp so they can confirm
    socket.emit('message_sent', {
      id: messageId,
      content: lengthCheck.content,
      timestamp,
      isMine: true,
    });

    // Persist async — don't block the emit
    persistMessage(roomId, socket.id, lengthCheck.content).catch(console.error);
  });

  // ─── skip / end_chat ──────────────────────────────────────────────────────
  async function endChat(rejoin) {
    const partnerId = matchmaker.leaveRoom(socket.id);
    const partnerSocket = partnerId ? io.sockets.sockets.get(partnerId) : null;

    // Notify partner
    if (partnerSocket) {
      partnerSocket.emit('partner_disconnected', { reason: rejoin ? 'skipped' : 'ended' });
      // Partner goes back to idle
      await upsertSession(partnerId, { status: 'idle' }).catch(console.error);
    }

    if (rejoin) {
      // Immediately try to re-queue the skipper
      const match = matchmaker.tryMatch(socket.id);
      if (match) {
        const { roomId, partnerId: newPartnerId } = match;
        const newPartnerSocket = io.sockets.sockets.get(newPartnerId);
        socket.join(roomId);
        if (newPartnerSocket) newPartnerSocket.join(roomId);
        socket.emit('matched', { roomId });
        if (newPartnerSocket) newPartnerSocket.emit('matched', { roomId });
        await upsertSession(socket.id, { status: 'chatting', roomId, partnerId: newPartnerId }).catch(console.error);
        await upsertSession(newPartnerId, { status: 'chatting', roomId, partnerId: socket.id }).catch(console.error);
      } else {
        socket.emit('waiting');
        await upsertSession(socket.id, { status: 'waiting' }).catch(console.error);
      }
    } else {
      socket.emit('chat_ended');
      await upsertSession(socket.id, { status: 'idle' }).catch(console.error);
    }
  }

  socket.on('skip', () => endChat(true));
  socket.on('end_chat', () => endChat(false));

  // ─── disconnect ───────────────────────────────────────────────────────────
  socket.on('disconnect', async (reason) => {
    console.log(`[-] disconnected: ${socket.id} (${reason})`);
    const partnerId = matchmaker.cleanupSocket(socket.id);
    rateLimiter.cleanupSocket(socket.id);

    if (partnerId) {
      const partnerSocket = io.sockets.sockets.get(partnerId);
      if (partnerSocket) {
        partnerSocket.emit('partner_disconnected', { reason: 'disconnected' });
        await upsertSession(partnerId, { status: 'idle' }).catch(console.error);
      }
    }

    await deleteSession(socket.id).catch(console.error);
  });
};
