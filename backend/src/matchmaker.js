/**
 * In-memory waiting queue + room management.
 * One active chat per socket; rooms are simple pairs.
 */

// Set of socket IDs waiting for a match
const waitingQueue = new Set();

// roomId -> Set<socketId>  (always exactly 2 members when active)
const rooms = new Map();

// socketId -> roomId  (reverse lookup)
const socketToRoom = new Map();

function enqueue(socketId) {
  waitingQueue.add(socketId);
}

function dequeue(socketId) {
  waitingQueue.delete(socketId);
}

/**
 * Try to match socketId with someone in the queue.
 * Returns { roomId, partnerId } or null if nobody is waiting.
 */
function tryMatch(socketId) {
  // Remove self from queue first (in case called while in queue)
  waitingQueue.delete(socketId);

  for (const candidateId of waitingQueue) {
    if (candidateId === socketId) continue;

    waitingQueue.delete(candidateId);

    const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    rooms.set(roomId, new Set([socketId, candidateId]));
    socketToRoom.set(socketId, roomId);
    socketToRoom.set(candidateId, roomId);

    return { roomId, partnerId: candidateId };
  }

  // Nobody available — add self to queue
  waitingQueue.add(socketId);
  return null;
}

function getRoomId(socketId) {
  return socketToRoom.get(socketId) || null;
}

function getPartner(socketId) {
  const roomId = socketToRoom.get(socketId);
  if (!roomId) return null;
  const members = rooms.get(roomId);
  if (!members) return null;
  for (const id of members) {
    if (id !== socketId) return id;
  }
  return null;
}

function leaveRoom(socketId) {
  const roomId = socketToRoom.get(socketId);
  if (!roomId) return null;

  const members = rooms.get(roomId);
  let partnerId = null;

  if (members) {
    for (const id of members) {
      if (id !== socketId) partnerId = id;
    }
    // Clean up room entirely
    rooms.delete(roomId);
    for (const id of members) {
      socketToRoom.delete(id);
    }
  }

  return partnerId; // caller must notify this partner
}

function cleanupSocket(socketId) {
  waitingQueue.delete(socketId);
  return leaveRoom(socketId);
}

function queueSize() {
  return waitingQueue.size;
}

module.exports = {
  enqueue,
  dequeue,
  tryMatch,
  getRoomId,
  getPartner,
  leaveRoom,
  cleanupSocket,
  queueSize,
};
