// Force test environment and an isolated dummy JWT secret BEFORE dotenv loads server/.env
// so tests never depend on or touch real Atlas credentials or secrets.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-not-for-production';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/unused-in-tests';
process.env.CLIENT_URL = 'http://localhost:5173';

// Work around Jest 30 VM-realm vs mongodb-driver BSON Map serialization for handshake metadata.
const clientMetadata = require('mongodb/lib/cmap/handshake/client_metadata');
const originalMakeClientMetadata = clientMetadata.makeClientMetadata;
clientMetadata.makeClientMetadata = async function patchedMakeClientMetadata(driverInfoList, options) {
  const doc = await originalMakeClientMetadata(driverInfoList, options);
  const obj = doc && typeof doc.toObject === 'function' ? doc.toObject() : doc;
  if (obj && obj.driver) {
    return doc;
  }
  return {
    toObject: () => ({
      driver: { name: 'nodejs|Mongoose', version: 'test' },
      os: { type: process.platform },
    }),
  };
};

