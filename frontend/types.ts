// FIX: Replaced placeholder content with type definitions used in the application.
export type Page = 'dashboard' | 'forum' | 'marketplace' | 'market-watch' | 'knowledge-hub';

export type Language = 'en' | 'mr';

export interface User {
    name: string;
    contact: string;
    password?: string; // Made optional for existing mock data, required for new users
    role?: 'admin' | 'user';
}

export interface CropPrice {
  cropName: string;
  price: string;
  unit: string;
  location: string;
  trend: 'up' | 'down' | 'stable';
}

export interface FarmingTip {
  title: string;
  content: string;
  category: string;
}

export interface LocalizedString {
    en: string;
    mr: string;
}

export interface ForumQuestion {
  id: number;
  user: User;
  title: LocalizedString;
  description: LocalizedString;
  answers: ForumAnswer[];
}

export interface ForumAnswer {
  id: number;
  user: User;
  text: LocalizedString;
  isAI?: boolean;
  votes: number;
}

export type ProductCategory = 'all' | 'tools' | 'machinery' | 'supplies';
export type ListingType = 'sell' | 'rent';

export interface Product {
    id: number;
    name: string;
    description: string;
    price: string;
    category: ProductCategory;
    seller: User;
    location: string;
    image: string;
    listingType: ListingType;
    isAvailable?: boolean; // Added for rental availability
}

export interface CropRecommendation {
  cropName: string;
  sowingSeason: string;
  reason: string;
}

export interface Order {
  id: number;
  buyer: User;
  seller: User;
  product: Product;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  timestamp: number;
}