import { MongoClient } from 'mongodb';
import config from './config';

const uri = config.get('mongodb.uri');
const databaseName = config.get('mongodb.database');

console.log('MongoDB configuration:', {
  hasUri: !!uri,
  databaseName,
  nodeEnv: process.env.NODE_ENV
});

if (!uri) {
  console.error('MONGODB_URI is not defined in environment variables');
  console.error('Available env vars:', Object.keys(process.env).filter(key => key.includes('MONGO')));
}

const options = {
  maxPoolSize: 10, // Maintain up to 10 socket connections
};

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

// Shares one client across requests (and across dev module reloads). A failed
// connection is forgotten, so the next request tries again instead of getting
// the same error until the server restarts.
export const getClient = (): Promise<MongoClient> => {
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = new MongoClient(uri, options)
      .connect()
      .catch(err => {
        console.error('Failed to connect to MongoDB:', err);
        global._mongoClientPromise = undefined;
        throw err;
      });
  }
  return global._mongoClientPromise;
};

// Export a helper function to get the configured database
export const getDatabase = async () => {
  try {
    const client = await getClient();
    const db = client.db(databaseName);
    console.log('Successfully connected to database:', db.databaseName);
    return db;
  } catch (error) {
    console.error('Error getting database:', error);
    console.error('MongoDB URI exists:', !!uri);
    console.error('Database name:', databaseName);
    throw error;
  }
};
