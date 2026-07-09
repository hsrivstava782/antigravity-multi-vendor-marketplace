require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { connectDB } = require('./src/config/database');
const { initSocket } = require('./src/socket/socketHandler');

const PORT = process.env.PORT || 5000;

// Create HTTP Server
const server = http.createServer(app);

// Initialize Socket.io
initSocket(server);

// Start Server after DB Connection
const startServer = async () => {
  console.log('Connecting to database...');
  await connectDB();
  
  server.listen(PORT, () => {
    console.log(`===================================================`);
    console.log(`  Antigravity Marketplace Server running on Port ${PORT}`);
    console.log(`  API docs available at: http://localhost:${PORT}/api-docs`);
    console.log(`===================================================`);
  });
};

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

// Handle uncaught exceptions and rejections
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err);
  // Optional: Graceful server close
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception thrown:', err);
  process.exit(1);
});
