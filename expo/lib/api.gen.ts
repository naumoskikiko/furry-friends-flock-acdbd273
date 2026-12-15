// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AcceptTermsOutput {
  accepted: boolean;
}
/** Records that the signed-in person agreed to the current terms. */
export function acceptTerms(): Promise<AcceptTermsOutput> {
  return api.post<AcceptTermsOutput>(`/api/public/terms`);
}

export interface BlockPersonInput {
  userId: string;
}
export interface BlockPersonOutput {
  blocked: boolean;
}
/** Blocks someone: their chat and messages stop showing for the signed-in person. */
export function blockPerson(input: BlockPersonInput): Promise<BlockPersonOutput> {
  return api.post<BlockPersonOutput>(`/api/public/blocks`, input);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
/** Deletes the signed-in person's account and everything they made, for good. */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
}

export interface GetLegalDocumentInput {
  slug: string;
}
export interface GetLegalDocumentOutput {
  title: string;
  content: string;
  version: string;
}
/** One of PetKeep's legal texts: terms, privacy, cookies or guidelines. */
export function getLegalDocument(input: GetLegalDocumentInput): Promise<GetLegalDocumentOutput> {
  const { slug, ...rest } = input;
  return api.get<GetLegalDocumentOutput>(`/api/public/legal/${encodeURIComponent(String(slug))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMeOutput {
  userId: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  twoFactorEnabled: boolean;
  termsAccepted: boolean;
}
/** The signed-in person's own account. */
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetPlaceInput {
  id: string;
}
export interface GetPlaceOutput {
  id: string;
  name: string;
  category: string;
  address: string | null;
  description: string | null;
  imageUrl: string | null;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  latitude: number;
  longitude: number;
}
/** One place, for its page in Explore. */
export function getPlace(input: GetPlaceInput): Promise<GetPlaceOutput> {
  const { id, ...rest } = input;
  return api.get<GetPlaceOutput>(`/api/public/places/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetProductInput {
  id: string;
}
export interface GetProductOutput {
  product: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    price: number;
    imageUrl: string | null;
    stock: number | null;
    storeId: string;
    storeName: string;
  };
  photos: string[];
}
/** One product on sale, with its extra photos. */
export function getProduct(input: GetProductInput): Promise<GetProductOutput> {
  const { id, ...rest } = input;
  return api.get<GetProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetStoreInput {
  id: string;
}
export interface GetStoreOutput {
  id: string;
  name: string;
  category: string;
  location: string | null;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  rating: number | null;
  reviews: number;
  deliveryAvailable: boolean;
  deliveryFee: number;
  pickupAvailable: boolean;
}
/** One verified store, for its page in the Market. */
export function getStore(input: GetStoreInput): Promise<GetStoreOutput> {
  const { id, ...rest } = input;
  return api.get<GetStoreOutput>(`/api/public/stores/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListBlockedPeopleOutput {
  people: {
    userId: string;
    name: string;
    username: string | null;
    avatarUrl: string | null;
  }[];
}
/** The people the signed-in person has blocked, most recent first. */
export function listBlockedPeople(): Promise<ListBlockedPeopleOutput> {
  return api.get<ListBlockedPeopleOutput>(`/api/public/blocks`);
}

export interface ListConversationsOutput {
  conversations: {
    id: string;
    isGroup: boolean;
    title: string;
    avatarUrl: string | null;
    otherUserId: string | null;
    memberCount: number;
    pinned: boolean;
    muted: boolean;
    lastMessage: {
      preview: string;
      at: string;
      mine: boolean;
    } | null;
    unreadCount: number;
  }[];
}
/** The signed-in person's chats: pinned first, then the most recent. */
export function listConversations(): Promise<ListConversationsOutput> {
  return api.get<ListConversationsOutput>(`/api/public/conversations`);
}

export interface ListMessagesInput {
  id: string;
  before?: string;
}
export interface ListMessagesOutput {
  conversation: {
    id: string;
    isGroup: boolean;
    title: string;
    avatarUrl: string | null;
    otherUserId: string | null;
    memberCount: number;
    blocked: boolean;
  };
  messages: {
    id: string;
    senderId: string;
    senderName: string;
    mine: boolean;
    kind: string;
    text: string;
    label: string | null;
    imageUrl: string | null;
    createdAt: string;
    edited: boolean;
    seen: boolean;
    clientTempId: string | null;
  }[];
  older: string | null;
}
/** One chat with a page of its messages, newest first. Pass the oldest one received to get the page before it. */
export function listMessages(input: ListMessagesInput): Promise<ListMessagesOutput> {
  const { id, ...rest } = input;
  return api.get<ListMessagesOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/messages` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListPlacesInput {
  category?: string;
  q?: string;
}
export interface ListPlacesOutput {
  places: {
    id: string;
    name: string;
    category: string;
    address: string | null;
    description: string | null;
    imageUrl: string | null;
    openingHours: string | null;
    phone: string | null;
    website: string | null;
    rating: number | null;
    latitude: number;
    longitude: number;
  }[];
}
/** Pet-friendly places for Explore, best rated first. */
export function listPlaces(input: ListPlacesInput = {}): Promise<ListPlacesOutput> {
  return api.get<ListPlacesOutput>(`/api/public/places` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListProductsInput {
  storeId?: string;
}
export interface ListProductsOutput {
  products: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    price: number;
    imageUrl: string | null;
    stock: number | null;
    storeId: string;
    storeName: string;
  }[];
}
/** Products on sale, featured first; one store's products when storeId is given. */
export function listProducts(input: ListProductsInput = {}): Promise<ListProductsOutput> {
  return api.get<ListProductsOutput>(`/api/public/products` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListStoresOutput {
  stores: {
    id: string;
    name: string;
    category: string;
    location: string | null;
    description: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
    rating: number | null;
    reviews: number;
    deliveryAvailable: boolean;
    deliveryFee: number;
    pickupAvailable: boolean;
  }[];
}
/** Verified stores in the Market. */
export function listStores(): Promise<ListStoresOutput> {
  return api.get<ListStoresOutput>(`/api/public/stores`);
}

export interface MarkConversationReadInput {
  id: string;
}
export interface MarkConversationReadOutput {
  marked: number;
}
/** Marks what the others wrote in a chat as read by the signed-in person. */
export function markConversationRead(input: MarkConversationReadInput): Promise<MarkConversationReadOutput> {
  const { id, ...rest } = input;
  return api.post<MarkConversationReadOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/read`, rest);
}

export interface ReportMessageInput {
  id: string;
  reason: string;
  description?: string;
}
export interface ReportMessageOutput {
  reported: boolean;
}
/** Reports a message someone else wrote, for PetKeep's moderators. */
export function reportMessage(input: ReportMessageInput): Promise<ReportMessageOutput> {
  const { id, ...rest } = input;
  return api.post<ReportMessageOutput>(`/api/public/messages/${encodeURIComponent(String(id))}/report`, rest);
}

export interface SearchPeopleInput {
  q: string;
}
export interface SearchPeopleOutput {
  people: {
    userId: string;
    name: string;
    username: string | null;
    avatarUrl: string | null;
  }[];
}
/** People on PetKeep whose name or username holds the typed text, to start a chat with. */
export function searchPeople(input: SearchPeopleInput): Promise<SearchPeopleOutput> {
  return api.get<SearchPeopleOutput>(`/api/public/people` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SendMessageInput {
  id: string;
  text: string;
  clientTempId: string;
}
export interface SendMessageOutput {
  id: string;
  senderId: string;
  senderName: string;
  mine: boolean;
  kind: string;
  text: string;
  label: string | null;
  imageUrl: string | null;
  createdAt: string;
  edited: boolean;
  seen: boolean;
  clientTempId: string | null;
}
/** Sends words to a chat the signed-in person is in. */
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  const { id, ...rest } = input;
  return api.post<SendMessageOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}/messages`, rest);
}

export interface StartConversationInput {
  userId: string;
}
export interface StartConversationOutput {
  conversationId: string;
}
/** Opens the chat with one person, creating it when there is none yet. */
export function startConversation(input: StartConversationInput): Promise<StartConversationOutput> {
  return api.post<StartConversationOutput>(`/api/public/conversations`, input);
}

export interface UnblockPersonInput {
  userId: string;
}
export interface UnblockPersonOutput {
  blocked: boolean;
}
/** Lifts a block the signed-in person set. */
export function unblockPerson(input: UnblockPersonInput): Promise<UnblockPersonOutput> {
  const { userId, ...rest } = input;
  return api.delete<UnblockPersonOutput>(`/api/public/blocks/${encodeURIComponent(String(userId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}
