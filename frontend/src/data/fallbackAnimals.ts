import type { SyntheticEvent } from 'react';
import { Animal } from '../types';

/**
 * Built-in animal catalog used when the backend API / database is unreachable,
 * so visitors always see animals and verified pictures on the front page.
 * All 11 images are served locally from /public/images/.
 */
export const FALLBACK_ANIMALS: Animal[] = [
  {
    _id: 'seed-lion', name: 'African Lion', scientificName: 'Panthera leo', category: 'Mammals',
    image: '/images/lion.jpg', habitat: 'Savannas & Grasslands', diet: 'Carnivore',
    conservationStatus: 'Vulnerable',
    description: "Known as the King of the Jungle, lions are magnificent big cats that live in complex social groups called prides. The male's distinctive mane is a symbol of strength and dominance.",
    tags: ['Majestic', 'Regal', 'Wild'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-red-panda', name: 'Red Panda', scientificName: 'Ailurus fulgens', category: 'Mammals',
    image: '/images/red_panda.jpg', habitat: 'Eastern Himalayas', diet: 'Herbivore (Bamboo)',
    conservationStatus: 'Endangered',
    description: 'Slightly larger than a domestic cat with reddish-brown fur and a bushy tail. Red pandas are known for their playful and curious nature in the bamboo forests of the Himalayas.',
    tags: ['Adorable', 'Cute', 'Rare'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-whale', name: 'Humpback Whale', scientificName: 'Megaptera novaeangliae', category: 'Marine Life',
    image: '/images/whale.jpg', habitat: 'Global Oceans', diet: 'Krill & Small Fish',
    conservationStatus: 'Least Concern',
    description: 'Famous for their complex underwater songs and spectacular breaching displays. Humpback whales travel thousands of ocean miles during their annual migrations.',
    tags: ['Gentle Giant', 'Mysterious', 'Inspiring'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-macaw', name: 'Scarlet Macaw', scientificName: 'Ara macao', category: 'Birds',
    image: '/images/macaw.jpg', habitat: 'Tropical Rainforests', diet: 'Fruits & Seeds',
    conservationStatus: 'Least Concern',
    description: 'Strikingly beautiful tropical parrots with vivid red, yellow, and blue plumage. Scarlet Macaws are highly intelligent and can live up to 75 years.',
    tags: ['Vibrant', 'Intelligent', 'Colorful'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-snow-leopard', name: 'Snow Leopard', scientificName: 'Panthera uncia', category: 'Mammals',
    image: '/images/snow_leopard.jpg', habitat: 'High Mountain Ranges of Central Asia', diet: 'Carnivore',
    conservationStatus: 'Vulnerable',
    description: 'Known as the "Ghost of the Mountains", the Snow Leopard is one of the most elusive big cats. Its thick spotted fur provides perfect camouflage against rocky alpine terrain.',
    tags: ['Stealthy', 'Enigmatic', 'Majestic'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-golden-retriever', name: 'Golden Retriever', scientificName: 'Canis lupus familiaris', category: 'Pets',
    image: '/images/golden_retriever.jpg', habitat: 'Domestic / Homes', diet: 'Omnivore',
    conservationStatus: 'Domesticated',
    description: 'One of the most beloved dog breeds worldwide. Golden Retrievers are celebrated for their affectionate temperament, exceptional intelligence, and unwavering loyalty.',
    tags: ['Friendly', 'Playful', 'Loyal'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-crocodile', name: 'Nile Crocodile', scientificName: 'Crocodylus niloticus', category: 'Reptiles',
    image: '/images/crocodile.jpg', habitat: 'Sub-Saharan Africa & Nile River', diet: 'Carnivore',
    conservationStatus: 'Least Concern',
    description: "One of Africa's largest and most feared predators. Nile crocodiles are apex predators found in rivers, lakes and marshes, known for their patient ambush hunting.",
    tags: ['Powerful', 'Ancient', 'Apex Predator'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-iguana', name: 'Green Iguana', scientificName: 'Iguana iguana', category: 'Reptiles',
    image: '/images/iguana.jpg', habitat: 'Central & South American Rainforests', diet: 'Herbivore',
    conservationStatus: 'Least Concern',
    description: 'A large arboreal lizard native to tropical rainforests. Green iguanas are excellent climbers and swimmers, often found basking in trees near rivers.',
    tags: ['Exotic', 'Colorful', 'Arboreal'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-turtle', name: 'Leatherback Sea Turtle', scientificName: 'Dermochelys coriacea', category: 'Reptiles',
    image: '/images/turtle.jpg', habitat: 'Open Oceans Worldwide', diet: 'Carnivore (Jellyfish)',
    conservationStatus: 'Vulnerable',
    description: "The world's largest sea turtle and one of the most widely distributed reptiles on Earth. Leatherbacks undertake some of the longest migrations of any animal.",
    tags: ['Ancient', 'Resilient', 'Migratory'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-komodo', name: 'Komodo Dragon', scientificName: 'Varanus komodoensis', category: 'Reptiles',
    image: '/images/komodo.jpg', habitat: 'Indonesian Islands (Komodo, Flores)', diet: 'Carnivore',
    conservationStatus: 'Endangered',
    description: 'The largest living lizard on Earth, growing up to 3 metres long. Komodo dragons are formidable predators with powerful jaws and venomous saliva.',
    tags: ['Formidable', 'Ancient', 'Island Predator'], featured: true, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
  {
    _id: 'seed-python', name: 'Burmese Python', scientificName: 'Python bivittatus', category: 'Reptiles',
    image: '/images/python.jpg', habitat: 'Southeast Asian Rainforests', diet: 'Carnivore',
    conservationStatus: 'Vulnerable',
    description: 'One of the five largest snake species in the world. Burmese pythons are powerful constrictors, known for their impressive size and beautiful patterned scales.',
    tags: ['Powerful', 'Exotic', 'Constrictor'], featured: false, ratingCount: 0, ratingSum: 0, likeCount: 0, likedBy: [],
  },
];

/** Filter the fallback catalog the same way the backend does. */
export function filterFallbackAnimals(category: string, search: string): Animal[] {
  const q = search.trim().toLowerCase();
  return FALLBACK_ANIMALS.filter((a) => {
    const matchesCategory = !category || category === 'All' || a.category === category;
    const matchesSearch =
      !q ||
      [a.name, a.scientificName, a.description, a.habitat].some((f) => f.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });
}

const LOCAL_IMAGE_BY_KEYWORD: Array<[string, string]> = [
  ['lion', '/images/lion.jpg'],
  ['panda', '/images/red_panda.jpg'],
  ['whale', '/images/whale.jpg'],
  ['macaw', '/images/macaw.jpg'],
  ['parrot', '/images/macaw.jpg'],
  ['leopard', '/images/snow_leopard.jpg'],
  ['retriever', '/images/golden_retriever.jpg'],
  ['dog', '/images/golden_retriever.jpg'],
  ['crocodile', '/images/crocodile.jpg'],
  ['iguana', '/images/iguana.jpg'],
  ['turtle', '/images/turtle.jpg'],
  ['komodo', '/images/komodo.jpg'],
  ['python', '/images/python.jpg'],
  ['snake', '/images/python.jpg'],
];

const CATEGORY_DEFAULT_IMAGE: Record<string, string> = {
  Mammals: '/images/lion.jpg',
  Birds: '/images/macaw.jpg',
  'Marine Life': '/images/whale.jpg',
  Reptiles: '/images/komodo.jpg',
  Pets: '/images/golden_retriever.jpg',
};

/** Best local picture for an animal, used when its remote image fails to load. */
export function getLocalAnimalImage(animal: Pick<Animal, 'name' | 'category'>): string {
  const name = (animal.name || '').toLowerCase();
  const match = LOCAL_IMAGE_BY_KEYWORD.find(([kw]) => name.includes(kw));
  if (match) return match[1];
  return CATEGORY_DEFAULT_IMAGE[animal.category] || '/images/lion.jpg';
}

/**
 * Resolve the most reliable image URL for an animal:
 * - Preserves custom uploaded URLs (e.g. Cloudinary) unchanged.
 * - Maps built-in species with empty, relative /images/, or Unsplash seed URLs
 *   to their verified local /images/<species>.jpg asset.
 */
export function resolveAnimalImage(animal: Pick<Animal, 'name' | 'category' | 'image'>): string {
  const raw = (animal.image || '').trim();
  const name = (animal.name || '').toLowerCase();
  const keywordMatch = LOCAL_IMAGE_BY_KEYWORD.find(([kw]) => name.includes(kw));

  if (!raw) {
    return getLocalAnimalImage(animal);
  }

  if (raw.startsWith('/images/test_images/')) {
    return keywordMatch ? keywordMatch[1] : raw.replace('/images/test_images/', '/images/');
  }

  if (raw.includes('images.unsplash.com') || raw.startsWith('/images/')) {
    if (keywordMatch) return keywordMatch[1];
  }

  return raw;
}

/** onError handler: swap a broken image for a verified local picture (at most twice). */
export function handleAnimalImageError(
  e: SyntheticEvent<HTMLImageElement>,
  animal: Pick<Animal, 'name' | 'category'>
) {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === 'category') return;
  const localMatch = getLocalAnimalImage(animal);
  if (img.dataset.fallbackApplied !== 'species' && !img.src.endsWith(localMatch)) {
    img.dataset.fallbackApplied = 'species';
    img.src = localMatch;
    return;
  }
  img.dataset.fallbackApplied = 'category';
  img.src = CATEGORY_DEFAULT_IMAGE[animal.category] || '/images/lion.jpg';
}
