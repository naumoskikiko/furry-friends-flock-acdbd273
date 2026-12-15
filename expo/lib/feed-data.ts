import type { ImageSource } from "expo-image";

// Example people, pets and posts shown until the phone app reads PetKeep's real feed.
// The shapes follow the real records (profiles, pets, posts), so screens keep working when the source changes.

export type Person = {
  id: string;
  fullName: string;
  username: string;
  bio: string;
  location: string;
  followers: number;
  following: number;
};

export type Pet = {
  id: string;
  ownerId: string;
  name: string;
  animalType: string;
  breed: string;
  age: string;
  photo: ImageSource | number;
};

export type Post = {
  id: string;
  authorId: string;
  petId: string;
  photo: ImageSource | number;
  /** Width divided by height of the photo. */
  aspect: number;
  caption: string;
  location: string;
  minutesAgo: number;
  likes: number;
};

export const ME = "ana";

const photos = {
  river: require("../assets/sample/post-river.jpg"),
  blanket: require("../assets/sample/post-blanket.jpg"),
  trail: require("../assets/sample/post-trail.jpg"),
  snow: require("../assets/sample/post-snow.jpg"),
  window: require("../assets/sample/post-window.jpg"),
  cafe: require("../assets/sample/post-cafe.jpg"),
  park: require("../assets/sample/post-park.jpg"),
  bandana: require("../assets/sample/post-bandana.jpg"),
} as const;

export const PEOPLE: Person[] = [
  { id: "ana", fullName: "Ana Petrovska", username: "ana.petrovska", bio: "Mila's human. Zuza's staff. Skopje mornings and long park walks.", location: "Skopje", followers: 212, following: 5 },
  { id: "darko", fullName: "Darko Stojanov", username: "darko.s", bio: "Leo and I walk the Vardar quay every evening.", location: "Skopje", followers: 348, following: 190 },
  { id: "stefan", fullName: "Stefan Ilievski", username: "stefan.hikes", bio: "Trails around Vodno and Ohrid with Riki.", location: "Ohrid", followers: 521, following: 264 },
  { id: "marko", fullName: "Marko Dimitrievski", username: "marko.d", bio: "Aris lives for the first snow on Pelister.", location: "Bitola", followers: 187, following: 143 },
  { id: "ivana", fullName: "Ivana Nikolova", username: "ivana.n", bio: "Sivko sleeps, I take photos.", location: "Skopje", followers: 96, following: 121 },
  { id: "elena", fullName: "Elena Trajkovska", username: "elena.walks", bio: "Dog walker in Karposh. Bruno and Luna come along.", location: "Skopje", followers: 764, following: 302 },
];

export const PETS: Pet[] = [
  { id: "mila", ownerId: "ana", name: "Mila", animalType: "Dog", breed: "Golden Retriever", age: "4 months", photo: photos.park },
  { id: "zuza", ownerId: "ana", name: "Zuza", animalType: "Cat", breed: "Ginger tabby", age: "3 years", photo: photos.blanket },
  { id: "leo", ownerId: "darko", name: "Leo", animalType: "Dog", breed: "Golden Retriever", age: "5 years", photo: photos.river },
  { id: "riki", ownerId: "stefan", name: "Riki", animalType: "Dog", breed: "Mixed breed", age: "2 years", photo: photos.trail },
  { id: "aris", ownerId: "marko", name: "Aris", animalType: "Dog", breed: "Siberian Husky", age: "6 years", photo: photos.snow },
  { id: "sivko", ownerId: "ivana", name: "Sivko", animalType: "Cat", breed: "Grey tabby", age: "7 years", photo: photos.window },
  { id: "luna", ownerId: "elena", name: "Luna", animalType: "Dog", breed: "Labrador", age: "5 months", photo: photos.cafe },
  { id: "bruno", ownerId: "elena", name: "Bruno", animalType: "Dog", breed: "French Bulldog", age: "4 years", photo: photos.bandana },
];

export const POSTS: Post[] = [
  { id: "p1", authorId: "darko", petId: "leo", photo: photos.river, aspect: 4 / 5, caption: "Evening lap done. He refuses to leave until the lights come on.", location: "Vardar quay, Skopje", minutesAgo: 38, likes: 84 },
  { id: "p2", authorId: "ana", petId: "zuza", photo: photos.blanket, aspect: 1, caption: "My blanket, apparently.", location: "Skopje", minutesAgo: 140, likes: 41 },
  { id: "p3", authorId: "stefan", petId: "riki", photo: photos.trail, aspect: 4 / 5, caption: "First leaves of the season and Riki found every single one.", location: "Vodno", minutesAgo: 310, likes: 132 },
  { id: "p4", authorId: "elena", petId: "luna", photo: photos.cafe, aspect: 4 / 5, caption: "Luna's first cafe visit. She was very patient for almost four minutes.", location: "Debar Maalo, Skopje", minutesAgo: 60 * 22, likes: 207 },
  { id: "p5", authorId: "marko", petId: "aris", photo: photos.snow, aspect: 1, caption: "Snow on Pelister. Someone is finally happy.", location: "Pelister, Bitola", minutesAgo: 60 * 30, likes: 96 },
  { id: "p6", authorId: "ivana", petId: "sivko", photo: photos.window, aspect: 4 / 5, caption: "The basil is his now.", location: "Skopje", minutesAgo: 60 * 52, likes: 58 },
  { id: "p7", authorId: "ana", petId: "mila", photo: photos.park, aspect: 1, caption: "Mila met the City Park for the first time today.", location: "City Park, Skopje", minutesAgo: 60 * 75, likes: 119 },
  { id: "p8", authorId: "elena", petId: "bruno", photo: photos.bandana, aspect: 1, caption: "Bruno dressed for the weekend.", location: "Karposh, Skopje", minutesAgo: 60 * 120, likes: 73 },
];

/** The people this phone follows before the person changes anything. */
export const DEFAULT_FOLLOWING = ["darko", "stefan", "marko", "ivana", "elena"];

export function getPerson(id: string): Person | undefined {
  return PEOPLE.find((p) => p.id === id);
}

export function getPet(id: string): Pet | undefined {
  return PETS.find((p) => p.id === id);
}

export function getPost(id: string): Post | undefined {
  return POSTS.find((p) => p.id === id);
}

export function petsOf(ownerId: string): Pet[] {
  return PETS.filter((p) => p.ownerId === ownerId);
}

export function postsBy(authorId: string): Post[] {
  return POSTS.filter((p) => p.authorId === authorId);
}

/** The feed: newest first, from the people followed plus the person's own posts. */
export function feedFor(following: readonly string[]): Post[] {
  return POSTS.filter((p) => p.authorId === ME || following.includes(p.authorId)).sort((a, b) => a.minutesAgo - b.minutesAgo);
}

export function initialsOf(fullName: string): string {
  return fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/** How long ago, the way people say it: "38 min", "5 h", "Yesterday", "3 days". */
export function timeAgo(minutes: number): string {
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days`;
}
