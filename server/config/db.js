import mongoose from 'mongoose';
import { env } from './env.js';

let supportsTransactions = false;

export const isTransactionSupported = () => supportsTransactions;

export const connectDB = async (customUri) => {
  const uri = customUri || env.mongoUri;
  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  // Detect whether connected MongoDB supports multi-document transactions (replica set / mongos)
  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }

  return conn;
};
