const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../../src/models/User');
const { signToken } = require('../../src/utils/token');

async function connectTestDB() {
  const uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    throw new Error('TEST_MONGO_URI is not set. Check Jest globalSetup.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });
}

async function clearTestDB() {
  if (mongoose.connection.readyState !== 1) return;
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
}

async function disconnectTestDB() {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
}

async function createUser({
  name,
  email,
  password = 'TestPassword@123',
  role = 'member',
  isActive = true,
}) {
  const passwordHash = await bcrypt.hash(password, 4); // low cost for fast tests
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    isActive,
  });
  const token = signToken({ sub: user._id.toString(), role: user.role });
  return { user, token, password };
}

async function seedActors() {
  const admin = await createUser({
    name: 'Admin User',
    email: 'admin@test.local',
    role: 'admin',
  });
  const manager1 = await createUser({
    name: 'Manager One',
    email: 'manager1@test.local',
    role: 'manager',
  });
  const manager2 = await createUser({
    name: 'Manager Two',
    email: 'manager2@test.local',
    role: 'manager',
  });
  const member1 = await createUser({
    name: 'Member One',
    email: 'member1@test.local',
    role: 'member',
  });
  const member2 = await createUser({
    name: 'Member Two',
    email: 'member2@test.local',
    role: 'member',
  });
  const member3 = await createUser({
    name: 'Member Three',
    email: 'member3@test.local',
    role: 'member',
  });

  return { admin, manager1, manager2, member1, member2, member3 };
}

module.exports = {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
  createUser,
  seedActors,
};
