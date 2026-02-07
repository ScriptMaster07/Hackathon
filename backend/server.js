import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// MongoDB Connection
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.log('⚠️  MongoDB URI not set. Using demo mode without persistent storage.');
      console.log('To enable MongoDB:');
      console.log('1. Sign up at https://www.mongodb.com/cloud/atlas');
      console.log('2. Create a cluster and get your connection string');
      console.log('3. Add MONGODB_URI to .env file');
      return false;
    }

    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ MongoDB Connected');
    return true;
  } catch (error) {
    console.log('⚠️  MongoDB connection failed:', error.message);
    console.log('Continuing in demo mode...');
    return false;
  }
};

// Routes
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server running', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Server error' });
});

// Start server
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`\n🚀 Orbit Backend Server running on http://localhost:${PORT}`);
    console.log(`📝 API Documentation:`);
    console.log(`   POST   /api/auth/register - Register new user`);
    console.log(`   POST   /api/auth/login    - Login user`);
    console.log(`   POST   /api/auth/admin-login - Admin demo login`);
    console.log(`\n`);
  });
};

startServer();
