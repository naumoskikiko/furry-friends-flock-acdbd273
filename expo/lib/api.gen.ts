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

export interface AddSafeZoneInput {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}
export interface AddSafeZoneOutput {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  active: boolean;
}
/** Adds a round safe zone to a tracker. Answers 403 while tracking is not on for it. */
export function addSafeZone(input: AddSafeZoneInput): Promise<AddSafeZoneOutput> {
  const { id, ...rest } = input;
  return api.post<AddSafeZoneOutput>(`/api/public/trackers/${encodeURIComponent(String(id))}/zones`, rest);
}

export interface AddTrackerInput {
  petName: string;
  deviceId: string;
  breed?: string;
}
export interface AddTrackerOutput {
  id: string;
  petName: string;
  breed: string | null;
  deviceId: string;
  photoUrl: string | null;
  plan: {
    active: boolean;
    free: boolean;
    endsAt: string | null;
    ended: boolean;
  };
}
/** Registers a tracker by the code printed on it. A code already registered answers 409. */
export function addTracker(input: AddTrackerInput): Promise<AddTrackerOutput> {
  return api.post<AddTrackerOutput>(`/api/public/trackers`, input);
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

export interface GetTrackerInput {
  id: string;
}
export interface GetTrackerOutput {
  tracker: {
    id: string;
    petName: string;
    breed: string | null;
    deviceId: string;
    photoUrl: string | null;
    plan: {
      active: boolean;
      free: boolean;
      endsAt: string | null;
      ended: boolean;
    };
  };
  position: {
    latitude: number;
    longitude: number;
    battery: number | null;
    at: string;
  } | null;
  zones: {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    radius: number;
    active: boolean;
  }[];
}
/** One tracker of the signed-in person. Its latest position and safe zones come only while tracking is on for it; otherwise position is null and zones is empty. */
export function getTracker(input: GetTrackerInput): Promise<GetTrackerOutput> {
  const { id, ...rest } = input;
  return api.get<GetTrackerOutput>(`/api/public/trackers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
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

export interface ListTrackerPlansOutput {
  plans: {
    id: string;
    name: string;
    days: number;
    priceEur: number;
  }[];
}
/** The plans that turn tracking on for one tracker, cheapest first. */
export function listTrackerPlans(): Promise<ListTrackerPlansOutput> {
  return api.get<ListTrackerPlansOutput>(`/api/public/tracker-plans`);
}

export interface ListTrackerPositionsInput {
  id: string;
  hours: number;
}
export interface ListTrackerPositionsOutput {
  positions: {
    latitude: number;
    longitude: number;
    battery: number | null;
    at: string;
  }[];
}
/** Where a tracker has been over the last `hours`, oldest first: at most the 1000 most recent positions. Answers 403 while tracking is not on for it. */
export function listTrackerPositions(input: ListTrackerPositionsInput): Promise<ListTrackerPositionsOutput> {
  const { id, ...rest } = input;
  return api.get<ListTrackerPositionsOutput>(`/api/public/trackers/${encodeURIComponent(String(id))}/positions` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListTrackersOutput {
  trackers: {
    id: string;
    petName: string;
    breed: string | null;
    deviceId: string;
    photoUrl: string | null;
    plan: {
      active: boolean;
      free: boolean;
      endsAt: string | null;
      ended: boolean;
    };
  }[];
}
/** The signed-in person's pet trackers, newest first, each with whether tracking is on for it. */
export function listTrackers(): Promise<ListTrackersOutput> {
  return api.get<ListTrackersOutput>(`/api/public/trackers`);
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

export interface RecordTrackerPositionInput {
  id: string;
  latitude: number;
  longitude: number;
  battery?: number;
}
export interface RecordTrackerPositionOutput {
  latitude: number;
  longitude: number;
  battery: number | null;
  at: string;
}
/** Saves a position the phone just received from the tracker over Bluetooth. Answers 403 while tracking is not on for it. */
export function recordTrackerPosition(input: RecordTrackerPositionInput): Promise<RecordTrackerPositionOutput> {
  const { id, ...rest } = input;
  return api.post<RecordTrackerPositionOutput>(`/api/public/trackers/${encodeURIComponent(String(id))}/positions`, rest);
}

export interface RemoveSafeZoneInput {
  id: string;
}
export interface RemoveSafeZoneOutput {
  removed: boolean;
}
/** Removes one of the signed-in person's safe zones. */
export function removeSafeZone(input: RemoveSafeZoneInput): Promise<RemoveSafeZoneOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveSafeZoneOutput>(`/api/public/zones/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RemoveTrackerInput {
  id: string;
}
export interface RemoveTrackerOutput {
  removed: boolean;
}
/** Removes a tracker of the signed-in person, with its recorded positions and safe zones. */
export function removeTracker(input: RemoveTrackerInput): Promise<RemoveTrackerOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveTrackerOutput>(`/api/public/trackers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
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

export interface SearchPostsInput {
  q: string;
}
export interface SearchPostsOutput {
  posts: {
    id: string;
    imageUrl: string | null;
    caption: string | null;
  }[];
}
/** Posts the caller may see whose caption holds the typed text, newest first, for Explore's search. */
export function searchPosts(input: SearchPostsInput): Promise<SearchPostsOutput> {
  return api.get<SearchPostsOutput>(`/api/public/posts` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface UpdateSafeZoneInput {
  id: string;
  active: boolean;
}
export interface UpdateSafeZoneOutput {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  active: boolean;
}
/** Turns one of the signed-in person's safe zones on or off. */
export function updateSafeZone(input: UpdateSafeZoneInput): Promise<UpdateSafeZoneOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateSafeZoneOutput>(`/api/public/zones/${encodeURIComponent(String(id))}`, rest);
}
