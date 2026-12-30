import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import Rating from '../models/Rating';
import Animal from '../models/Animal';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import {
  inMemoryAnimals,
  inMemoryRatings,
  isDbConnected
} from '../data/inMemoryStore';

const router = Router();

function getInMemoryRatingStats(animalId: string) {
  const all = inMemoryRatings.filter((r) => r.animalId === animalId);
  const ratingCount = all.length;
  const ratingSum = all.reduce((sum, r) => sum + r.rating, 0);
  const averageRating = ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null;
  return { ratingCount, ratingSum, averageRating };
}

// POST /api/animals/:id/rate — Create or update a rating (auth required)
router.post('/animals/:id/rate', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;
    const username = req.user?.username!;

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const animal = await Animal.findById(id);
        if (!animal) {
          return res.status(404).json({ message: 'Animal not found.' });
        }

        const existing = await Rating.findOne({ animalId: id, username });
        if (existing) {
          const oldRating = existing.rating;
          existing.rating = numericRating;
          existing.updatedAt = new Date();
          await existing.save();

          await Animal.findByIdAndUpdate(id, {
            $inc: { ratingSum: numericRating - oldRating }
          });

          const stats = await getRatingStats(id);
          return res.json({ message: 'Rating updated.', userRating: numericRating, ...stats });
        } else {
          await Rating.create({ animalId: id, username, rating: numericRating });
          await Animal.findByIdAndUpdate(id, {
            $inc: { ratingCount: 1, ratingSum: numericRating }
          });

          const stats = await getRatingStats(id);
          return res.status(201).json({ message: 'Rating submitted.', userRating: numericRating, ...stats });
        }
      } catch (dbErr: any) {
        console.warn('MongoDB rating error, falling back to memory store:', dbErr.message);
      }
    }

    const memAnimal = inMemoryAnimals.find((a) => a._id === id);
    if (!memAnimal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const existing = inMemoryRatings.find((r) => r.animalId === id && r.username === username);
    if (existing) {
      const oldRating = existing.rating;
      existing.rating = numericRating;
      existing.updatedAt = new Date();
      memAnimal.ratingSum += numericRating - oldRating;
      const stats = getInMemoryRatingStats(id);
      return res.json({ message: 'Rating updated.', userRating: numericRating, ...stats });
    } else {
      inMemoryRatings.push({
        animalId: id,
        username,
        rating: numericRating,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      memAnimal.ratingCount += 1;
      memAnimal.ratingSum += numericRating;
      const stats = getInMemoryRatingStats(id);
      return res.status(201).json({ message: 'Rating submitted.', userRating: numericRating, ...stats });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Error submitting rating: ' + err.message });
  }
});

// GET /api/animals/:id/ratings — Get rating stats + current user's rating
router.get('/animals/:id/ratings', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    let decodedUsername: string | null = null;
    if (token) {
      try {
        const secret = process.env.JWT_SECRET || 'faunapulse_super_secret_jwt_key_2026';
        const decoded: any = jwt.verify(token, secret);
        decodedUsername = decoded?.username || null;
      } catch {}
    }

    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const stats = await getRatingStats(id);
        let userRating: number | null = null;
        if (decodedUsername) {
          const existing = await Rating.findOne({ animalId: id, username: decodedUsername });
          if (existing) userRating = existing.rating;
        }
        return res.json({ ...stats, userRating });
      } catch (dbErr: any) {
        console.warn('MongoDB fetch ratings error, falling back to memory store:', dbErr.message);
      }
    }

    const stats = getInMemoryRatingStats(id);
    const existing = decodedUsername
      ? inMemoryRatings.find((r) => r.animalId === id && r.username === decodedUsername)
      : undefined;
    return res.json({ ...stats, userRating: existing ? existing.rating : null });
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching ratings: ' + err.message });
  }
});

async function getRatingStats(animalId: string) {
  const all = await Rating.find({ animalId });
  const ratingCount = all.length;
  const ratingSum = all.reduce((sum: number, r: any) => sum + r.rating, 0);
  const averageRating = ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null;
  return { ratingCount, ratingSum, averageRating };
}

export default router;
