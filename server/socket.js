const { Server } = require('socket.io');
const supabase = require('./supabase');

let io = null;

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    transports: ['websocket', 'polling'],
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Missing auth token'));

      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data || !data.user) return next(new Error('Invalid token'));
      socket.userId = data.user.id;
      next();
    } catch (_) {
      next(new Error('Auth error'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) socket.join(`user:${socket.userId}`);
    socket.on('disconnect', () => {});
  });

  return io;
}

function getIO() {
  return io;
}

function emitToUser(userId, event, payload) {
  try {
    if (io && userId) io.to(`user:${userId}`).emit(event, payload);
  } catch (_) {}
}

module.exports = { initSocket, getIO, emitToUser };