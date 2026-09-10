import { Router, Request, Response } from 'express';
import Animal from '../models/Animal';
import { uploadCloudinary } from '../config/cloudinary';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Real seed animals â€” ALL interaction data starts at zero
export const SEED_ANIMALS = [
  {
    name: 'African Lion', scientificName: 'Panthera leo', category: 'Mammals',
    image: 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?w=800&q=80',
    habitat: 'Savannas & Grasslands', diet: 'Carnivore', conservationStatus: 'Vulnerable',
    description: "Known as the King of the Jungle, lions are magnificent big cats that live in complex social groups called prides. The male's distinctive mane is a symbol of strength and dominance.",
    tags: ['Majestic', 'Regal', 'Wild'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Red Panda', scientificName: 'Ailurus fulgens', category: 'Mammals',
    image: 'https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=800&q=80',
    habitat: 'Eastern Himalayas', diet: 'Herbivore (Bamboo)', conservationStatus: 'Endangered',
    description: 'Slightly larger than a domestic cat with reddish-brown fur and a bushy tail. Red pandas are known for their playful and curious nature in the bamboo forests of the Himalayas.',
    tags: ['Adorable', 'Cute', 'Rare'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Humpback Whale', scientificName: 'Megaptera novaeangliae', category: 'Marine Life',
    image: 'https://images.unsplash.com/photo-1568430462989-44163eb1752f?w=800&q=80',
    habitat: 'Global Oceans', diet: 'Krill & Small Fish', conservationStatus: 'Least Concern',
    description: 'Famous for their complex underwater songs and spectacular breaching displays. Humpback whales travel thousands of ocean miles during their annual migrations.',
    tags: ['Gentle Giant', 'Mysterious', 'Inspiring'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Scarlet Macaw', scientificName: 'Ara macao', category: 'Birds',
    image: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=800&q=80',
    habitat: 'Tropical Rainforests', diet: 'Fruits & Seeds', conservationStatus: 'Least Concern',
    description: 'Strikingly beautiful tropical parrots with vivid red, yellow, and blue plumage. Scarlet Macaws are highly intelligent and can live up to 75 years.',
    tags: ['Vibrant', 'Intelligent', 'Colorful'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Snow Leopard', scientificName: 'Panthera uncia', category: 'Mammals',
    image: 'https://images.unsplash.com/photo-1456926631375-92c8ce872def?w=800&q=80',
    habitat: 'High Mountain Ranges of Central Asia', diet: 'Carnivore', conservationStatus: 'Vulnerable',
    description: 'Known as the "Ghost of the Mountains", the Snow Leopard is one of the most elusive big cats. Its thick spotted fur provides perfect camouflage against rocky alpine terrain.',
    tags: ['Stealthy', 'Enigmatic', 'Majestic'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Golden Retriever', scientificName: 'Canis lupus familiaris', category: 'Pets',
    image: 'https://images.unsplash.com/photo-1633722715463-d30f4f325e24?w=800&q=80',
    habitat: 'Domestic / Homes', diet: 'Omnivore', conservationStatus: 'Domesticated',
    description: 'One of the most beloved dog breeds worldwide. Golden Retrievers are celebrated for their affectionate temperament, exceptional intelligence, and unwavering loyalty.',
    tags: ['Friendly', 'Playful', 'Loyal'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Nile Crocodile', scientificName: 'Crocodylus niloticus', category: 'Reptiles',
    image: 'https://images.unsplash.com/photo-1610058895817-4f0e7c5e5a26?w=800&q=80',
    habitat: 'Sub-Saharan Africa & Nile River', diet: 'Carnivore', conservationStatus: 'Least Concern',
    description: "One of Africa's largest and most feared predators. Nile crocodiles are apex predators found in rivers, lakes and marshes, known for their patient ambush hunting.",
    tags: ['Powerful', 'Ancient', 'Apex Predator'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Green Iguana', scientificName: 'Iguana iguana', category: 'Reptiles',
    image: 'https://images.unsplash.com/photo-1516598540642-e8f40a09d939?w=800&q=80',
    habitat: 'Central & South American Rainforests', diet: 'Herbivore', conservationStatus: 'Least Concern',
    description: 'A large arboreal lizard native to tropical rainforests. Green iguanas are excellent climbers and swimmers, often found basking in trees near rivers.',
    tags: ['Exotic', 'Colorful', 'Arboreal'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Leatherback Sea Turtle', scientificName: 'Dermochelys coriacea', category: 'Reptiles',
    image: 'https://images.unsplash.com/photo-1591025207163-942350e47db2?w=800&q=80',
    habitat: 'Open Oceans Worldwide', diet: 'Carnivore (Jellyfish)', conservationStatus: 'Vulnerable',
    description: 'The world\'s largest sea turtle and one of the most widely distributed reptiles on Earth. Leatherbacks undertake some of the longest migrations of any animal.',
    tags: ['Ancient', 'Resilient', 'Migratory'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Komodo Dragon', scientificName: 'Varanus komodoensis', category: 'Reptiles',
    image: 'https://images.unsplash.com/photo-1497206365907-f5e630693df0?w=800&q=80',
    habitat: 'Indonesian Islands (Komodo, Flores)', diet: 'Carnivore', conservationStatus: 'Endangered',
    description: 'The largest living lizard on Earth, growing up to 3 metres long. Komodo dragons are formidable predators with powerful jaws and venomous saliva.',
    tags: ['Formidable', 'Ancient', 'Island Predator'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  },
  {
    name: 'Burmese Python', scientificName: 'Python bivittatus', category: 'Reptiles',
    image: 'https://images.unsplash.com/photo-1531386323-a7a42b9e7a5b?w=800&q=80',
    habitat: 'Southeast Asian Rainforests', diet: 'Carnivore', conservationStatus: 'Vulnerable',
    description: 'One of the five largest snake species in the world. Burmese pythons are powerful constrictors, known for their impressive size and beautiful patterned scales.',
    tags: ['Powerful', 'Exotic', 'Constrictor'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
  }
];

// GET ALL ANIMALS â€” MongoDB only, no fallback fake data
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, search } = req.query;
    let query: any = {};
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
    return res.json(animals);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching animals: ' + err.message });
  }
});

// GET SINGLE ANIMAL BY ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const animal = await Animal.findById(req.params.id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }
    return res.json(animal);
  } catch (err: any) {
    res.status(500).json({ message: 'Error fetching animal: ' + err.message });
  }
});

// CREATE NEW ANIMAL WITH CLOUDINARY UPLOAD
router.post('/', uploadCloudinary.single('photo'), async (req: Request, res: Response) => {
  try {
    const { name, scientificName, category, habitat, diet, description, imageUrl } = req.body;
    if (!name || !habitat || !description) {
      return res.status(400).json({ message: 'Name, habitat, and description are required.' });
    }
    let finalImageUrl = imageUrl || 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?w=800&q=80';
    if (req.file && (req.file as any).path) {
      finalImageUrl = (req.file as any).path;
    }
    const newAnimal = await Animal.create({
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
      ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: []
    });
    return res.status(201).json(newAnimal);
  } catch (err: any) {
    res.status(500).json({ message: 'Error adding animal: ' + err.message });
  }
});

// LIKE / UNLIKE ANIMAL (auth required)
router.post('/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const username = req.user?.username!;
    const animal = await Animal.findById(id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }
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
  } catch (err: any) {
    res.status(500).json({ message: 'Error toggling like: ' + err.message });
  }
});

export default router;

