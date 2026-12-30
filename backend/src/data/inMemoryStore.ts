import mongoose from 'mongoose';

export interface InMemoryAnimal {
  _id: string;
  name: string;
  scientificName: string;
  category: string;
  image: string;
  habitat: string;
  diet: string;
  conservationStatus: string;
  description: string;
  tags: string[];
  featured: boolean;
  ratingCount: number;
  ratingSum: number;
  likeCount: number;
  likedBy: string[];
  createdAt: Date;
}

export interface InMemoryComment {
  _id: string;
  animalId: string;
  username: string;
  avatarColor: string;
  rating?: number;
  tag: string;
  text: string;
  likes: number;
  likedBy: string[];
  createdAt: Date;
}

export interface InMemoryRating {
  animalId: string;
  username: string;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

// Canonical seed animals using verified local photographs served from /images/
export const SEED_ANIMALS = [
  {
    name: 'African Lion', scientificName: 'Panthera leo', category: 'Mammals',
    image: '/images/lion.jpg',
    habitat: 'Savannas & Grasslands', diet: 'Carnivore', conservationStatus: 'Vulnerable',
    description: "Known as the King of the Jungle, lions are magnificent big cats that live in complex social groups called prides. The male's distinctive mane is a symbol of strength and dominance.",
    tags: ['Majestic', 'Regal', 'Wild'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Red Panda', scientificName: 'Ailurus fulgens', category: 'Mammals',
    image: '/images/red_panda.jpg',
    habitat: 'Eastern Himalayas', diet: 'Herbivore (Bamboo)', conservationStatus: 'Endangered',
    description: 'Slightly larger than a domestic cat with reddish-brown fur and a bushy tail. Red pandas are known for their playful and curious nature in the bamboo forests of the Himalayas.',
    tags: ['Adorable', 'Cute', 'Rare'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Humpback Whale', scientificName: 'Megaptera novaeangliae', category: 'Marine Life',
    image: '/images/whale.jpg',
    habitat: 'Global Oceans', diet: 'Krill & Small Fish', conservationStatus: 'Least Concern',
    description: 'Famous for their complex underwater songs and spectacular breaching displays. Humpback whales travel thousands of ocean miles during their annual migrations.',
    tags: ['Gentle Giant', 'Mysterious', 'Inspiring'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Scarlet Macaw', scientificName: 'Ara macao', category: 'Birds',
    image: '/images/macaw.jpg',
    habitat: 'Tropical Rainforests', diet: 'Fruits & Seeds', conservationStatus: 'Least Concern',
    description: 'Strikingly beautiful tropical parrots with vivid red, yellow, and blue plumage. Scarlet Macaws are highly intelligent and can live up to 75 years.',
    tags: ['Vibrant', 'Intelligent', 'Colorful'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Snow Leopard', scientificName: 'Panthera uncia', category: 'Mammals',
    image: '/images/snow_leopard.jpg',
    habitat: 'High Mountain Ranges of Central Asia', diet: 'Carnivore', conservationStatus: 'Vulnerable',
    description: 'Known as the "Ghost of the Mountains", the Snow Leopard is one of the most elusive big cats. Its thick spotted fur provides perfect camouflage against rocky alpine terrain.',
    tags: ['Stealthy', 'Enigmatic', 'Majestic'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Golden Retriever', scientificName: 'Canis lupus familiaris', category: 'Pets',
    image: '/images/golden_retriever.jpg',
    habitat: 'Domestic / Homes', diet: 'Omnivore', conservationStatus: 'Domesticated',
    description: 'One of the most beloved dog breeds worldwide. Golden Retrievers are celebrated for their affectionate temperament, exceptional intelligence, and unwavering loyalty.',
    tags: ['Friendly', 'Playful', 'Loyal'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Nile Crocodile', scientificName: 'Crocodylus niloticus', category: 'Reptiles',
    image: '/images/crocodile.jpg',
    habitat: 'Sub-Saharan Africa & Nile River', diet: 'Carnivore', conservationStatus: 'Least Concern',
    description: "One of Africa's largest and most feared predators. Nile crocodiles are apex predators found in rivers, lakes and marshes, known for their patient ambush hunting.",
    tags: ['Powerful', 'Ancient', 'Apex Predator'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Green Iguana', scientificName: 'Iguana iguana', category: 'Reptiles',
    image: '/images/iguana.jpg',
    habitat: 'Central & South American Rainforests', diet: 'Herbivore', conservationStatus: 'Least Concern',
    description: 'A large arboreal lizard native to tropical rainforests. Green iguanas are excellent climbers and swimmers, often found basking in trees near rivers.',
    tags: ['Exotic', 'Colorful', 'Arboreal'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Leatherback Sea Turtle', scientificName: 'Dermochelys coriacea', category: 'Reptiles',
    image: '/images/turtle.jpg',
    habitat: 'Open Oceans Worldwide', diet: 'Carnivore (Jellyfish)', conservationStatus: 'Vulnerable',
    description: "The world's largest sea turtle and one of the most widely distributed reptiles on Earth. Leatherbacks undertake some of the longest migrations of any animal.",
    tags: ['Ancient', 'Resilient', 'Migratory'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Komodo Dragon', scientificName: 'Varanus komodoensis', category: 'Reptiles',
    image: '/images/komodo.jpg',
    habitat: 'Indonesian Islands (Komodo, Flores)', diet: 'Carnivore', conservationStatus: 'Endangered',
    description: 'The largest living lizard on Earth, growing up to 3 metres long. Komodo dragons are formidable predators with powerful jaws and venomous saliva.',
    tags: ['Formidable', 'Ancient', 'Island Predator'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  },
  {
    name: 'Burmese Python', scientificName: 'Python bivittatus', category: 'Reptiles',
    image: '/images/python.jpg',
    habitat: 'Southeast Asian Rainforests', diet: 'Carnivore', conservationStatus: 'Vulnerable',
    description: 'One of the five largest snake species in the world. Burmese pythons are powerful constrictors, known for their impressive size and beautiful patterned scales.',
    tags: ['Powerful', 'Exotic', 'Constrictor'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [] as string[]
  }
];

const STABLE_IDS = [
  'mem-lion',
  'mem-red-panda',
  'mem-whale',
  'mem-macaw',
  'mem-snow-leopard',
  'mem-golden-retriever',
  'mem-crocodile',
  'mem-iguana',
  'mem-turtle',
  'mem-komodo',
  'mem-python'
];

export const inMemoryAnimals: InMemoryAnimal[] = SEED_ANIMALS.map((a, idx) => ({
  ...a,
  _id: STABLE_IDS[idx] || `mem-animal-${idx}`,
  tags: [...a.tags],
  likedBy: [...a.likedBy],
  createdAt: new Date(Date.now() - (SEED_ANIMALS.length - idx) * 60000)
}));

export const inMemoryComments: InMemoryComment[] = [];
export const inMemoryRatings: InMemoryRating[] = [];

export const isDbConnected = (): boolean => mongoose.connection.readyState === 1;
