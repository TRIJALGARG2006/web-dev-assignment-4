const mongoose = require('mongoose');

const connectDatabase = async (mongoUri) => {
  const conn = await mongoose.connect(mongoUri);
  console.log(
    `[database] Connected to MongoDB (${conn.connection.host}/${conn.connection.name})`
  );
  return conn;
};

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[database] MongoDB connection closed');
  }
};

module.exports = { connectDatabase, disconnectDatabase };
