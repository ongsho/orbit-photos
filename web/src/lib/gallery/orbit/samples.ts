export type SamplePhoto = { id: string; src: string; en: string; bn: string; focus?: string };

const src = (id: string) => `/orbit-preview/${id}.webp`;
const photo = (id: string, en: string, bn: string, focus?: string): SamplePhoto => ({
  id,
  src: src(id),
  en,
  bn,
  focus,
});

const trawler = photo('trawler', 'Fishing trawler at Saint Martin', 'সেন্ট মার্টিনে মাছ ধরার ট্রলার', '78% 60%');
const dog = photo('dog', 'Golden retriever', 'গোল্ডেন রিট্রিভার', '50% 25%');
const fishRice = photo('fish-rice', 'Hilsa and rice', 'ইলিশ ভাত', '50% 70%');
const mustard = photo('mustard', 'Running through a mustard field', 'সর্ষে খেতে দৌড়', '68% 50%');
const riverBoats = photo('river-boats', 'Boats on the river, from above', 'ওপর থেকে নদীর নৌকা');
const tea = photo('tea', 'Tea garden in Sreemangal', 'শ্রীমঙ্গলের চা-বাগান');
const umbrellas = photo('umbrellas', "Umbrellas on Cox's Bazar beach", 'কক্সবাজার সৈকতের ছাতা', '80% 75%');
const moonBoats = photo('moon-boats', "Moon boats at Cox's Bazar", 'কক্সবাজারের চাঁদ নৌকা', '50% 78%');
const sweets = photo('sweets', 'Food for a turmeric night', 'গায়ে হলুদের খাবার');
const palm = photo('palm', 'Beach flowers under a palm', 'নারকেল গাছের নিচে সৈকতের ফুল', '80% 50%');

/** Square prints for the opening film: eight that get backed up first, then the ones that stay on the phone. */
export const prints: SamplePhoto[] = [
  trawler,
  sweets,
  mustard,
  moonBoats,
  dog,
  tea,
  umbrellas,
  fishRice,
  riverBoats,
  palm,
  photo('dusk', 'Sunset', 'সূর্যাস্ত'),
  photo('lake', 'Mountain lake', 'পাহাড়ি হ্রদ'),
  photo('bullock-cart', 'Bullock cart', 'গরুর গাড়ি'),
  photo('curry', 'Beef curry', 'গরুর মাংস'),
  photo('sun', 'Morning field', 'ভোরের মাঠ'),
].map((item) => ({ ...item, src: `/orbit-preview/s/${item.id}.webp` }));
/** Full-size photos for the memories scene. */
export const memoryPhotos = { trawler, sweets, mustard, dog };
export const framePhotos = [moonBoats, sweets, palm, dog, fishRice, mustard];
export const closingPhoto = photo('dusk', "Sunset on Cox's Bazar beach", 'কক্সবাজার সৈকতে সূর্যাস্ত', '50% 60%');

/** A made-up phone for the backup calculator. The names are folders Android phones really have. */
export const sampleAlbums = [
  { id: 'camera', en: 'Camera', bn: 'ক্যামেরা', items: 4120, bytes: 14_200_000_000, cover: trawler.src },
  {
    id: 'whatsapp',
    en: 'WhatsApp Images',
    bn: 'WhatsApp-এর ছবি',
    items: 2318,
    bytes: 3_100_000_000,
    cover: sweets.src,
  },
  { id: 'video', en: 'WhatsApp Video', bn: 'WhatsApp-এর ভিডিও', items: 96, bytes: 6_400_000_000, cover: mustard.src },
  { id: 'screenshots', en: 'Screenshots', bn: 'স্ক্রিনশট', items: 641, bytes: 600_000_000, cover: src('screenshot') },
];

/** Shown on /source. Keep in step with docs/orbit/landing-images.md. */
export const photoCredits = [
  {
    title: 'Bengali Beef curry',
    author: 'Syed Sajidul Islam',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Bengali_Beef_curry.jpg',
  },
  {
    title: 'Ananto Biswas Utshow Collecting sugarcane molasses from the field',
    author: 'Ananto Biswas Utshow',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Ananto_Biswas_Utshow_Collecting_sugarcane_molasses_from_the_field.jpg',
  },
  {
    title: 'Saint Martin (6)',
    author: 'ROCKY',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Saint_Martin_(6).jpg',
  },
  {
    title: "Saint Martin's Island",
    author: 'Niaz morshed Shovon',
    license: 'Public domain',
    href: 'https://commons.wikimedia.org/wiki/File:Saint_Martin%27s_Island.JPG',
  },
  {
    title: "Cox's Bazar sea beach 01",
    author: 'Tanweer Morshed',
    license: 'CC BY-SA 3.0',
    href: 'https://commons.wikimedia.org/wiki/File:Cox%27s_Bazar_sea_beach_01.jpg',
  },
  {
    title: 'Sea Beach View',
    author: 'Fahimabrar420',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Sea_Beach_View.jpg',
  },
  {
    title: "Cox's Bazar beach (3991311)",
    author: 'Md Faysal Ahmed',
    license: 'CC0',
    href: 'https://commons.wikimedia.org/wiki/File:Cox%27s_Bazar_beach_(3991311).jpg',
  },
  {
    title: 'Ilish Bhaat',
    author: 'Sohel Commons',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Ilish_Bhaat.jpg',
  },
  {
    title: 'Ratargul 0276',
    author: 'Abdulmominbd',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Ratargul_0276.jpg',
  },
  {
    title: 'Celebrating The Spirit Of Bangladesh',
    author: 'Jubersahel001',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Celebrating_The_Spirit_Of_Bangladesh.jpg',
  },
  {
    title: 'Tea garden , shrimangal',
    author: 'Asikul Islam Himel',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Tea_garden_,_shrimangal.jpg',
  },
  {
    title: "Bangladeshi traditional turmeric night's food and its decoration",
    author: 'Syed Sajidul Islam',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Bangladeshi_traditional_turmeric_night%27s_food_and_its_decoration.jpg',
  },
  {
    title: 'Lake cabin',
    author: 'Unsplash',
    license: 'Unsplash License',
    href: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e',
  },
  {
    title: 'Morning field',
    author: 'Unsplash',
    license: 'Unsplash License',
    href: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8',
  },
  {
    title: 'Golden retriever',
    author: 'Unsplash',
    license: 'Unsplash License',
    href: 'https://images.unsplash.com/photo-1552053831-71594a27632d',
  },
];
