import { Router, Request, Response } from 'express';
import Comment from '../models/Comment';
import Animal from '../models/Animal';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// GET ALL COMMENTS ACROSS ALL ANIMALS — returns newest first
router.get('/comments', async (_req: Request, res: Response) => {
  try {
    const comments = await Comment.find().sort({ createdAt: -1 });
    return res.json(comments);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching all comments: ' + err.message });
  }
});

// GET COMMENTS FOR AN ANIMAL — returns real DB data only, empty array if none
router.get('/animals/:animalId/comments', async (req: Request, res: Response) => {
  try {
    const { animalId } = req.params;
    const comments = await Comment.find({ animalId }).sort({ createdAt: -1 });
    return res.json(comments);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching comments: ' + err.message });
  }
});

// POST COMMENT (auth required)
router.post('/animals/:animalId/comments', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { animalId } = req.params;
    const { rating, tag, text, avatarColor } = req.body;
    const username = req.user?.username;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }

    const numericRating = rating ? Number(rating) : undefined;
    if (numericRating !== undefined && (numericRating < 1 || numericRating > 5)) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    const newComment = await Comment.create({
      animalId,
      username,
      avatarColor: avatarColor || '#10b981',
      rating: numericRating,
      tag: tag || 'Majestic',
      text: text.trim(),
      likes: 0,
      likedBy: []
    });

    // If a rating was included, also update animal ratingSum/Count
    if (numericRating) {
      await Animal.findByIdAndUpdate(animalId, {
        $inc: { ratingCount: 1, ratingSum: numericRating }
      });
    }

    return res.status(201).json(newComment);
  } catch (err: any) {
    res.status(500).json({ message: 'Error submitting comment: ' + err.message });
  }
});

// PUT /comments/:id â€” Edit own comment (auth required)
router.put('/comments/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { text, tag } = req.body;
    const username = req.user?.username;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }
    if (comment.username !== username) {
      return res.status(403).json({ message: 'You can only edit your own comments.' });
    }

    comment.text = text.trim();
    if (tag) comment.tag = tag;
    await comment.save();

    return res.json(comment);
  } catch (err: any) {
    res.status(500).json({ message: 'Error editing comment: ' + err.message });
  }
});

// POST /comments/:id/like â€” Toggle helpful vote on a comment (auth required)
router.post('/comments/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const username = req.user?.username!;

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }

    const isLiked = comment.likedBy.includes(username);
    if (isLiked) {
      comment.likedBy = comment.likedBy.filter((u: string) => u !== username);
      comment.likes = Math.max(0, comment.likes - 1);
    } else {
      comment.likedBy.push(username);
      comment.likes += 1;
    }
    await comment.save();
    return res.json(comment);
  } catch (err: any) {
    res.status(500).json({ message: 'Error toggling helpful vote: ' + err.message });
  }
});

// DELETE /comments/:id â€” Delete own comment (auth required)
router.delete('/comments/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const username = req.user?.username;

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }
    if (comment.username !== username) {
      return res.status(403).json({ message: 'You can only delete your own comments.' });
    }

    await Comment.findByIdAndDelete(id);

    // Reverse the rating contribution if this comment had a rating
    if (comment.rating) {
      await Animal.findByIdAndUpdate(comment.animalId, {
        $inc: { ratingCount: -1, ratingSum: -comment.rating }
      });
    }

    return res.json({ message: 'Comment deleted successfully.' });
  } catch (err: any) {
    res.status(500).json({ message: 'Error deleting comment: ' + err.message });
  }
});

export default router;
