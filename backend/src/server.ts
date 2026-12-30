import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { connectDB } from './config/db';
import authRoutes from './routes/authRoutes';
import animalRoutes from './routes/animalRoutes';
import commentRoutes from './routes/commentRoutes';
import ratingRoutes from './routes/ratingRoutes';
import Animal from './models/Animal';
import { SEED_ANIMALS } from './routes/animalRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static public animal images
app.use('/images', express.static(path.join(__dirname, '../../public/images')));

// Connect to MongoDB Atlas (retrying every 30s if it fails), then auto-seed if empty
const connectWithRetry = async (): Promise<void> => {
  const ok = await connectDB();
  if (!ok) {
    console.warn('MongoDB not connected - retrying in 30 seconds...');
    setTimeout(connectWithRetry, 30000);
    return;
  }
  await seedIfEmpty();
};

const seedIfEmpty = async () => {
  try {
    const count = await Animal.countDocuments();
    if (count === 0) {
      console.log('ðŸŒ± Animals collection is empty â€” seeding initial data...');
      await Animal.insertMany(SEED_ANIMALS);
      console.log(`âœ… Seeded ${SEED_ANIMALS.length} animals into MongoDB.`);
    } else {
      console.log(`ðŸ“¦ Animals collection has ${count} records â€” skipping seed.`);
    }
  } catch (seedErr: any) {
    console.warn('âš ï¸  Auto-seed failed:', seedErr.message);
  }
};

connectWithRetry();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/animals', animalRoutes);
app.use('/api', ratingRoutes);
app.use('/api', commentRoutes);

// Root Route
app.get('/', (_req, res) => {
  res.json({
    status: 'online',
    message: 'Animal Feedback Community API is running',
    version: '2.0.0',
    timestamp: new Date().toISOString()
  });
});

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    service: 'Animal Feedback Community API',
    timestamp: new Date().toISOString()
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`ðŸš€ Animal Feedback Community API running on http://127.0.0.1:${PORT}`);
});

export default app;
