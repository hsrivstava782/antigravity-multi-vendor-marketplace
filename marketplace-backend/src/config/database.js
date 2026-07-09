const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer = null;

const connectDB = async () => {
  try {
    const connUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/marketplace';
    console.log(`Attempting to connect to MongoDB: ${connUri}`);
    
    // Set connection timeout to 3 seconds for quick failover to mock
    await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log('Successfully connected to external/local MongoDB.');
  } catch (error) {
    console.error('Failed to connect to primary MongoDB. Spinning up mongodb-memory-server fallback...', error.message);
    try {
      mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      await mongoose.connect(mongoUri);
      console.log(`Connected successfully to Mock In-Memory MongoDB at: ${mongoUri}`);
    } catch (innerError) {
      console.error('Critical: Failed to start mongodb-memory-server fallback:', innerError.message);
      process.exit(1);
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('MongoDB disconnected.');
  } catch (error) {
    console.error('Error disconnecting MongoDB:', error);
  }
};

module.exports = { connectDB, disconnectDB };
