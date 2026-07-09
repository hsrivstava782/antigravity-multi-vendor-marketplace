const Redis = require('ioredis');

let redisClient = null;

const initRedis = () => {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  console.log(`Attempting to connect to Redis: ${redisUrl}`);
  
  try {
    // Attempt connection with low maxRetriesPerRequest and timeout to fail quickly
    const client = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true // don't connect immediately on instantiation
    });

    client.on('error', (err) => {
      console.warn('Redis error occurred. Falling back to Mock Redis Client.', err.message);
      setupMockRedis();
    });

    client.on('connect', () => {
      console.log('Successfully connected to Redis.');
    });

    // Try to connect manually
    client.connect().catch((err) => {
      console.warn('Could not connect to Redis server. Falling back to Mock Redis Client.', err.message);
      setupMockRedis();
    });

    redisClient = client;
  } catch (error) {
    console.warn('Failed to initialize Redis client. Falling back to Mock Redis Client.', error.message);
    setupMockRedis();
  }
};

const setupMockRedis = () => {
  const store = new Map();
  console.log('Mock Redis Client Initialized.');
  redisClient = {
    get: async (key) => store.get(key) || null,
    set: async (key, value, mode, duration) => {
      store.set(key, value);
      // Optional: simulate expiry if mode === 'EX'
      if (mode === 'EX' && duration) {
        setTimeout(() => store.delete(key), duration * 1000);
      }
      return 'OK';
    },
    del: async (key) => {
      const deleted = store.delete(key);
      return deleted ? 1 : 0;
    },
    keys: async (pattern) => {
      const regexStr = pattern.replace(/\*/g, '.*');
      const regex = new RegExp(`^${regexStr}$`);
      return Array.from(store.keys()).filter(key => regex.test(key));
    },
    flushall: async () => {
      store.clear();
      return 'OK';
    },
    quit: async () => 'OK',
    status: 'mock'
  };
};

// Initialize right away
initRedis();

module.exports = {
  getRedisClient: () => redisClient,
  initRedis
};
