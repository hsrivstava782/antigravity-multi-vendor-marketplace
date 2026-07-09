const socketIo = require('socket.io');

let io = null;

const initSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: '*', // Allow all origins in dev, can restrict in production
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket client connected: ${socket.id}`);

    // Join room for specific user (buyer or seller) to receive targeted notifications
    socket.on('join_room', (userId) => {
      if (userId) {
        socket.join(userId);
        console.log(`Socket client ${socket.id} joined room: ${userId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket client disconnected: ${socket.id}`);
    });
  });

  return io;
};

const sendRealtimeNotification = (recipientId, notificationData) => {
  if (!io) {
    console.warn('Socket.io server is not initialized yet. Skipping real-time emit.');
    return;
  }
  
  // Emit to recipient's room
  io.to(recipientId.toString()).emit('notification', notificationData);
  console.log(`Realtime notification emitted to user room ${recipientId}:`, notificationData.title);
};

module.exports = {
  initSocket,
  sendRealtimeNotification
};
