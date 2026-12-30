import { Router, Request, Response } from 'express';
import Comment from '../models/Comment';
import Animal from '../models/Animal';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import {
  inMemoryAnimals,
  inMemoryComments,
  isDbConnected,
  InMemoryComment
} from '../data/inMemoryStore';

const router = Router();

// GET ALL COMMENTS ACROSS ALL ANIMALS — newest first
router.get('/comments', async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      try {
        const comments = await Comment.find().sort({ createdAt: -1 });
        return res.json(comments);
      } catch (dbErr: any) {
        console.warn('MongoDB fetch all comments error, falling back to memory store:', dbErr.message);
      }
    }

    const sorted = [...inMemoryComments].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
    return res.json(sorted);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching all comments: ' + err.message });
  }
});

// GET COMMENTS FOR AN ANIMAL
router.get('/animals/:animalId/comments', async (req: Request, res: Response) => {
  try {
    const { animalId } = req.params;

    if (isDbConnected() && !animalId.startsWith('mem-')) {
      try {
        const comments = await Comment.find({ animalId }).sort({ createdAt: -1 });
        return res.json(comments);
      } catch (dbErr: any) {
        console.warn('MongoDB fetch animal comments error, falling back to memory store:', dbErr.message);
      }
    }

    const list = inMemoryComments
      .filter((c) => c.animalId === animalId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return res.json(list);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching comments: ' + err.message });
  }
});

// POST COMMENT (auth required)
router.post('/animals/:animalId/comments', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { animalId } = req.params;
    const { rating, tag, text, avatarColor } = req.body;
    const username = req.user?.username!;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }

    const numericRating = rating ? Number(rating) : undefined;
    if (numericRating !== undefined && (numericRating < 1 || numericRating > 5)) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    if (isDbConnected() && !animalId.startsWith('mem-')) {
      try {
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

        if (numericRating) {
          await Animal.findByIdAndUpdate(animalId, {
            $inc: { ratingCount: 1, ratingSum: numericRating }
          });
        }

        return res.status(201).json(newComment);
      } catch (dbErr: any) {
        console.warn('MongoDB create comment error, saving to memory store:', dbErr.message);
      }
    }

    const memComment: InMemoryComment = {
      _id: `mem-c-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      animalId,
      username,
      avatarColor: avatarColor || '#10b981',
      rating: numericRating,
      tag: tag || 'Majestic',
      text: text.trim(),
      likes: 0,
      likedBy: [],
      createdAt: new Date()
    };
    inMemoryComments.unshift(memComment);

    if (numericRating) {
      const memAnimal = inMemoryAnimals.find((a) => a._id === animalId);
      if (memAnimal) {
        memAnimal.ratingCount += 1;
        memAnimal.ratingSum += numericRating;
      }
    }

    return res.status(201).json(memComment);
  } catch (err: any) {
    res.status(500).json({ message: 'Error submitting comment: ' + err.message });
  }
});

// PUT /comments/:id — Edit own comment (auth required)
router.put('/comments/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { text, tag } = req.body;
    const username = req.user?.username;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }

    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const comment = await Comment.findById(id);
        if (comment) {
          if (comment.username !== username) {
            return res.status(403).json({ message: 'You can only edit your own comments.' });
          }
          comment.text = text.trim();
          if (tag) comment.tag = tag;
          await comment.save();
          return res.json(comment);
        }
      } catch (dbErr: any) {
        console.warn('MongoDB edit comment error, checking memory store:', dbErr.message);
      }
    }

    const memComment = inMemoryComments.find((c) => c._id === id);
    if (!memComment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }
    if (memComment.username !== username) {
      return res.status(403).json({ message: 'You can only edit your own comments.' });
    }
    memComment.text = text.trim();
    if (tag) memComment.tag = tag;
    return res.json(memComment);
  } catch (err: any) {
    res.status(500).json({ message: 'Error editing comment: ' + err.message });
  }
});

// POST /comments/:id/like — Toggle helpful vote on a comment (auth required)
router.post('/comments/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const username = req.user?.username!;

    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const comment = await Comment.findById(id);
        if (comment) {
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
        }
      } catch (dbErr: any) {
        console.warn('MongoDB like comment error, checking memory store:', dbErr.message);
      }
    }

    const memComment = inMemoryComments.find((c) => c._id === id);
    if (!memComment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }
    const isLiked = memComment.likedBy.includes(username);
    if (isLiked) {
      memComment.likedBy = memComment.likedBy.filter((u) => u !== username);
      memComment.likes = Math.max(0, memComment.likes - 1);
    } else {
      memComment.likedBy.push(username);
      memComment.likes += 1;
    }
    return res.json(memComment);
  } catch (err: any) {
    res.status(500).json({ message: 'Error toggling helpful vote: ' + err.message });
  }
});

// DELETE /comments/:id — Delete own comment (auth required)
router.delete('/comments/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const username = req.user?.username;

    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const comment = await Comment.findById(id);
        if (comment) {
          if (comment.username !== username) {
            return res.status(403).json({ message: 'You can only delete your own comments.' });
          }
          await Comment.findByIdAndDelete(id);
          if (comment.rating) {
            await Animal.findByIdAndUpdate(comment.animalId, {
              $inc: { ratingCount: -1, ratingSum: -comment.rating }
            });
          }
          return res.json({ message: 'Comment deleted successfully.' });
        }
      } catch (dbErr: any) {
        console.warn('MongoDB delete comment error, checking memory store:', dbErr.message);
      }
    }

    const idx = inMemoryComments.findIndex((c) => c._id === id);
    if (idx === -1) {
      return res.status(404).json({ message: 'Comment not found.' });
    }
    const memComment = inMemoryComments[idx];
    if (memComment.username !== username) {
      return res.status(403).json({ message: 'You can only delete your own comments.' });
    }
    inMemoryComments.splice(idx, 1);

    if (memComment.rating) {
      const memAnimal = inMemoryAnimals.find((a) => a._id === memComment.animalId);
      if (memAnimal) {
        memAnimal.ratingCount = Math.max(0, memAnimal.ratingCount - 1);
        memAnimal.ratingSum = Math.max(0, memAnimal.ratingSum - memComment.rating);
      }
    }

    return res.json({ message: 'Comment deleted successfully.' });
  } catch (err: any) {
    res.status(500).json({ message: 'Error deleting comment: ' + err.message });
  }
});

export default router;
