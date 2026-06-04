import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGO_URI ;
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

