import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import Rating from '../models/Rating';
import Animal from '../models/Animal';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/animals/:id/rate — Create or update a rating (auth required)
router.post('/animals/:id/rate', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;
    const username = req.user?.username;

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    // Check animal exists
    const animal = await Animal.findById(id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    // Check if user already rated this animal
    const existing = await Rating.findOne({ animalId: id, username });

    if (existing) {
      // Update existing rating — adjust animal ratingSum
      const oldRating = existing.rating;
      existing.rating = numericRating;
      existing.updatedAt = new Date();
      await existing.save();

      // Update animal stats: remove old rating value, add new
      await Animal.findByIdAndUpdate(id, {
        $inc: { ratingSum: numericRating - oldRating }
      });

      // Recompute full average from all ratings
      const stats = await getRatingStats(id);
      return res.json({
        message: 'Rating updated.',
        userRating: numericRating,
        ...stats
      });
    } else {
      // Create new rating
      await Rating.create({ animalId: id, username, rating: numericRating });

      // Update animal stats
      await Animal.findByIdAndUpdate(id, {
        $inc: { ratingCount: 1, ratingSum: numericRating }
      });

      const stats = await getRatingStats(id);
      return res.status(201).json({
        message: 'Rating submitted.',
        userRating: numericRating,
        ...stats
      });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Error submitting rating: ' + err.message });
  }
});

// GET /api/animals/:id/ratings — Get rating stats + current user's rating
router.get('/animals/:id/ratings', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const stats = await getRatingStats(id);

    // If authenticated, also return user's own rating
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    let userRating: number | null = null;
    if (token) {
      try {
        const secret = process.env.JWT_SECRET || 'faunapulse_super_secret_jwt_key_2026';
        const decoded: any = jwt.verify(token, secret);
        const existing = await Rating.findOne({ animalId: id, username: decoded.username });
        if (existing) userRating = existing.rating;
      } catch (e) {}
    }

    return res.json({ ...stats, userRating });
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
