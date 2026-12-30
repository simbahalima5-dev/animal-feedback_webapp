import { Router, Request, Response, NextFunction } from 'express';
import Animal from '../models/Animal';
import { uploadCloudinary } from '../config/cloudinary';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import {
  SEED_ANIMALS,
  inMemoryAnimals,
  isDbConnected,
  InMemoryAnimal
} from '../data/inMemoryStore';

export { SEED_ANIMALS };

const router = Router();

const filterInMemoryAnimals = (category?: unknown, search?: unknown): InMemoryAnimal[] => {
  const q = search ? String(search).trim().toLowerCase() : '';
  return inMemoryAnimals
    .filter((a) => !category || category === 'All' || a.category === category)
    .filter(
      (a) =>
        !q ||
        [a.name, a.scientificName, a.description, a.habitat].some((f) =>
          f.toLowerCase().includes(q)
        )
    )
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
};

// Optional multipart photo upload middleware that won't crash JSON requests or missing Cloudinary config
const optionalPhotoUpload = (req: Request, res: Response, next: NextFunction) => {
  if (req.is('multipart/form-data')) {
    uploadCloudinary.single('photo')(req, res, (err: any) => {
      if (err) {
        console.warn('Cloudinary upload error, continuing with fallback image:', err.message);
      }
      next();
    });
  } else {
    next();
  }
};

// GET ALL ANIMALS — MongoDB primary with instant in-memory fallback when DB is disconnected
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, search } = req.query;

    if (isDbConnected()) {
      try {
        const query: any = {};
        if (category && category !== 'All') {
          query.category = category;
        }
        if (search) {
          const searchRegex = new RegExp(String(search), 'i');
          query.$or = [
            { name: searchRegex },
            { scientificName: searchRegex },
            { description: searchRegex },
            { habitat: searchRegex }
          ];
        }
        const animals = await Animal.find(query).sort({ featured: -1, createdAt: -1 });
        if (animals.length > 0 || (category && category !== 'All') || search) {
          return res.json(animals);
        }
      } catch (dbErr: any) {
        console.warn('MongoDB fetch animals error, falling back to memory store:', dbErr.message);
      }
    }

    return res.json(filterInMemoryAnimals(category, search));
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching animals: ' + err.message });
  }
});

// GET SINGLE ANIMAL BY ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const animal = await Animal.findById(id);
        if (animal) return res.json(animal);
      } catch (dbErr: any) {
        console.warn('MongoDB get animal error, checking memory store:', dbErr.message);
      }
    }

    const memAnimal = inMemoryAnimals.find((a) => a._id === id);
    if (!memAnimal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }
    return res.json(memAnimal);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching animal: ' + err.message });
  }
});

// CREATE NEW ANIMAL WITH OPTIONAL CLOUDINARY UPLOAD
router.post('/', optionalPhotoUpload, async (req: Request, res: Response) => {
  try {
    const { name, scientificName, category, habitat, diet, description, imageUrl, image } = req.body;
    if (!name || !habitat || !description) {
      return res.status(400).json({ message: 'Name, habitat, and description are required.' });
    }
    let finalImageUrl = imageUrl || image || '/images/lion.jpg';
    if (req.file && (req.file as any).path) {
      finalImageUrl = (req.file as any).path;
    }

    const payload = {
      name: name.trim(),
      scientificName: scientificName?.trim() || name.trim(),
      category: category || 'Mammals',
      image: finalImageUrl,
      habitat: habitat.trim(),
      diet: diet || 'Carnivore',
      conservationStatus: 'Protected',
      description: description.trim(),
      tags: [category || 'Mammals'],
      featured: false,
      ratingCount: 0,
      ratingSum: 0,
      likeCount: 0,
      likedBy: [] as string[]
    };

    if (isDbConnected()) {
      try {
        const newAnimal = await Animal.create(payload);
        return res.status(201).json(newAnimal);
      } catch (dbErr: any) {
        console.warn('MongoDB create animal error, saving to memory store:', dbErr.message);
      }
    }

    const memAnimal: InMemoryAnimal = {
      ...payload,
      _id: `mem-${Date.now()}`,
      createdAt: new Date()
    };
    inMemoryAnimals.unshift(memAnimal);
    return res.status(201).json(memAnimal);
  } catch (err: any) {
    res.status(500).json({ message: 'Error adding animal: ' + err.message });
  }
});

// LIKE / UNLIKE ANIMAL (auth required)
router.post('/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const username = req.user?.username!;

    if (isDbConnected() && !id.startsWith('mem-')) {
      try {
        const animal = await Animal.findById(id);
        if (animal) {
          const isLiked = animal.likedBy.includes(username);
          if (isLiked) {
            animal.likedBy = animal.likedBy.filter((u: string) => u !== username);
            animal.likeCount = Math.max(0, animal.likeCount - 1);
          } else {
            animal.likedBy.push(username);
            animal.likeCount += 1;
          }
          await animal.save();
          return res.json({ likeCount: animal.likeCount, liked: !isLiked });
        }
      } catch (dbErr: any) {
        console.warn('MongoDB like animal error, falling back to memory store:', dbErr.message);
      }
    }

    const memAnimal = inMemoryAnimals.find((a) => a._id === id);
    if (!memAnimal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }
    const isLiked = memAnimal.likedBy.includes(username);
    if (isLiked) {
      memAnimal.likedBy = memAnimal.likedBy.filter((u) => u !== username);
      memAnimal.likeCount = Math.max(0, memAnimal.likeCount - 1);
    } else {
      memAnimal.likedBy.push(username);
      memAnimal.likeCount += 1;
    }
    return res.json({ likeCount: memAnimal.likeCount, liked: !isLiked });
  } catch (err: any) {
    res.status(500).json({ message: 'Error toggling like: ' + err.message });
  }
});

export default router;
