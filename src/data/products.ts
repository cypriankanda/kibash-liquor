import { fullInventory } from './fullInventory';

export type ProductCategory = 
  | 'whiskey'
  | 'vodka'
  | 'gin'
  | 'beer'
  | 'wine'
  | 'brandy'
  | 'rum'
  | 'cream-liqueur'
  | 'cider'
  | 'ready-to-drink'
  | 'soft-drinks'
  | 'mixers';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  size: string;
  stock: number;
  image?: string;
  description?: string;
  isLastMinuteDeal?: boolean;
  discountPercent?: number;
}

// Seeded random for consistent deals across renders
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// Generate products from full inventory
export const products: Product[] = fullInventory.map((item, index) => {
  const category = item.category as ProductCategory;
  const rand = seededRandom(index + 42);
  const isLastMinuteDeal = rand < 0.08 && item.stock > 0;
  const discountPercent = isLastMinuteDeal ? Math.floor(seededRandom(index + 100) * 15) + 10 : undefined;
  const originalPrice = isLastMinuteDeal 
    ? Math.round(item.price / (1 - (discountPercent || 0) / 100))
    : undefined;
  
  return {
    id: `product-${index + 1}`,
    name: item.name,
    category,
    price: item.price,
    originalPrice,
    size: item.size,
    stock: item.stock,
    isLastMinuteDeal,
    discountPercent,
    description: `Premium ${category.replace(/-/g, ' ')} - ${item.size}`,
  };
});

// Get products by category
export function getProductsByCategory(category: ProductCategory): Product[] {
  return products.filter(p => p.category === category && p.stock > 0);
}

// Get all available products
export function getAvailableProducts(): Product[] {
  return products.filter(p => p.stock > 0);
}

// Get last minute deals
export function getLastMinuteDeals(): Product[] {
  return products.filter(p => p.isLastMinuteDeal && p.stock > 0);
}

// Get featured products (best sellers - high stock items)
export function getFeaturedProducts(): Product[] {
  return products
    .filter(p => p.stock >= 10)
    .sort((a, b) => b.stock - a.stock)
    .slice(0, 8);
}

// Category labels for display
export const categoryLabels: Record<ProductCategory, string> = {
  whiskey: 'Whiskey',
  vodka: 'Vodka',
  gin: 'Gin',
  beer: 'Beer',
  wine: 'Wine',
  brandy: 'Brandy',
  rum: 'Rum',
  'cream-liqueur': 'Cream Liqueurs',
  cider: 'Cider',
  'ready-to-drink': 'Ready to Drink',
  'soft-drinks': 'Soft Drinks',
  mixers: 'Mixers',
};

// Search products
export function searchProducts(query: string): Product[] {
  const lowerQuery = query.toLowerCase();
  return products.filter(p => 
    p.name.toLowerCase().includes(lowerQuery) ||
    p.category.includes(lowerQuery) ||
    p.size.toLowerCase().includes(lowerQuery) ||
    p.description?.toLowerCase().includes(lowerQuery)
  );
}
