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

// Helper to extract size from product name
function extractSize(name: string): string {
  const sizeMatch = name.match(/(\d+(?:\.\d+)?)\s*(ML|L|LITRE|LITRES)/i);
  if (sizeMatch) {
    const value = parseFloat(sizeMatch[1]);
    const unit = sizeMatch[2].toUpperCase();
    if (unit === 'ML') return `${value}ml`;
    if (unit === 'L' || unit === 'LITRE' || unit === 'LITRES') return `${value}L`;
  }
  return '750ml';
}

// Helper to categorize products
function categorizeProduct(name: string): ProductCategory {
  const lowerName = name.toLowerCase();
  
  // Whiskey
  if (lowerName.includes('whisky') || lowerName.includes('whiskey') || 
      lowerName.includes('jw ') || lowerName.includes('johnnie') ||
      lowerName.includes('jack daniel') || lowerName.includes('jameson') ||
      lowerName.includes('black label') || lowerName.includes('red label') ||
      lowerName.includes('vat 69') || lowerName.includes('grants') ||
      lowerName.includes('famous grouse') || lowerName.includes('william lawson') ||
      lowerName.includes('singleton') || lowerName.includes('j&b') ||
      lowerName.includes('jb rare') || lowerName.includes('imperial blue') ||
      lowerName.includes('black & white') || lowerName.includes('hunter') ||
      lowerName.includes('double black')) {
    return 'whiskey';
  }
  
  // Vodka
  if (lowerName.includes('vodka') || lowerName.includes('smirnoff') ||
      lowerName.includes('chrome vodka') || lowerName.includes('kibao vodka') ||
      lowerName.includes('flirt vodka') || lowerName.includes('absolut')) {
    return 'vodka';
  }
  
  // Gin
  if (lowerName.includes('gin') || lowerName.includes('gordons') ||
      lowerName.includes('gilbeys') || lowerName.includes('tanqueray') ||
      lowerName.includes('caribia') || lowerName.includes('chrome gin') ||
      lowerName.includes('gibsons')) {
    return 'gin';
  }
  
  // Beer
  if (lowerName.includes('lager') || lowerName.includes('tusker') ||
      lowerName.includes('pilsner') || lowerName.includes('heineken') ||
      lowerName.includes('balozi') || lowerName.includes('white cap') ||
      lowerName.includes('guinness') || lowerName.includes('desperrados') ||
      lowerName.includes('faxe') || lowerName.includes('king fisher')) {
    return 'beer';
  }
  
  // Wine
  if (lowerName.includes('wine') || lowerName.includes('4th street') ||
      lowerName.includes('fourth street') || lowerName.includes('drostdy') ||
      lowerName.includes('four cousins') || lowerName.includes('robertson') ||
      lowerName.includes('cellar cask') || lowerName.includes('caprice') ||
      lowerName.includes('chamdor') || lowerName.includes('samantha') ||
      lowerName.includes('asconi') || lowerName.includes('jacobs') ||
      lowerName.includes('mara ') || lowerName.includes('pierre marcel')) {
    return 'wine';
  }
  
  // Brandy
  if (lowerName.includes('brandy') || lowerName.includes('richot') ||
      lowerName.includes('viceroy') || lowerName.includes('county') ||
      lowerName.includes('napoleon') || lowerName.includes('hennessy')) {
    return 'brandy';
  }
  
  // Rum
  if (lowerName.includes('rum') || lowerName.includes('captain morgan') ||
      lowerName.includes('bacardi') || lowerName.includes('myers') ||
      lowerName.includes('old monk')) {
    return 'rum';
  }
  
  // Cream Liqueurs
  if (lowerName.includes('baileys') || lowerName.includes('amarula') ||
      lowerName.includes('best cream') || lowerName.includes('cream')) {
    return 'cream-liqueur';
  }
  
  // Cider
  if (lowerName.includes('cider') || lowerName.includes('savanna') ||
      lowerName.includes('hunters dry') || lowerName.includes('hunters gold') ||
      lowerName.includes('snapp')) {
    return 'cider';
  }
  
  // Ready to Drink
  if (lowerName.includes('smirnoff ice') || lowerName.includes('black ice') ||
      lowerName.includes('guarana') || lowerName.includes('kc ') ||
      lowerName.includes('orijin') || lowerName.includes('triple ace') ||
      lowerName.includes('v&a') || lowerName.includes('kane') ||
      lowerName.includes('konyagi') || lowerName.includes('jagermeister') ||
      lowerName.includes('southern comfort') || lowerName.includes('tequila') ||
      lowerName.includes('jose cuervo') || lowerName.includes('general meakins') ||
      lowerName.includes('oj ')) {
    return 'ready-to-drink';
  }
  
  // Soft Drinks
  if (lowerName.includes('coke') || lowerName.includes('sprite') ||
      lowerName.includes('fanta') || lowerName.includes('minute maid') ||
      lowerName.includes('delmonte') || lowerName.includes('dasani') ||
      lowerName.includes('monster') || lowerName.includes('redbull') ||
      lowerName.includes('red bull') || lowerName.includes('power play') ||
      lowerName.includes('predator')) {
    return 'soft-drinks';
  }
  
  // Mixers
  if (lowerName.includes('tonic') || lowerName.includes('schweppes') ||
      lowerName.includes('krest') || lowerName.includes('lemonade') ||
      lowerName.includes('lime juice')) {
    return 'mixers';
  }
  
  return 'ready-to-drink';
}

// Clean product name for display
function cleanProductName(name: string): string {
  return name
    .replace(/\s+/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .replace(/\d+\s*ml/gi, '')
    .replace(/\d+\s*l(itre)?s?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Product data from inventory (only items with stock > 0)
const rawProducts = [
  { name: "SNAPP APPLE FLAVOR 330ML", stock: 19, price: 200 },
  { name: "KC PINEAPPLE 250ML", stock: 30, price: 300 },
  { name: "KC PINEAPPLE 750ML", stock: 13, price: 780 },
  { name: "GORDONS GIN 750ML", stock: 4, price: 2300 },
  { name: "BALOZI LAGER CAN", stock: 43, price: 230 },
  { name: "WHITE CAP CAN", stock: 60, price: 250 },
  { name: "TUSKER LITE CAN", stock: 42, price: 270 },
  { name: "TUSKER MALT CAN", stock: 41, price: 270 },
  { name: "TUSKER CIDER CAN", stock: 58, price: 270 },
  { name: "VAT 69 750ML", stock: 6, price: 1650 },
  { name: "VAT 69 375ML", stock: 5, price: 900 },
  { name: "GILBEYS GIN 350ML", stock: 17, price: 670 },
  { name: "GILBEYS GIN 750ML", stock: 14, price: 1450 },
  { name: "JW BLACK LABEL 750ML", stock: 5, price: 3700 },
  { name: "GILBEYS GIN 250ML", stock: 12, price: 500 },
  { name: "SMIRNOFF VODKA 250ML", stock: 9, price: 500 },
  { name: "SMIRNOFF VODKA 750ML", stock: 6, price: 1450 },
  { name: "RICHOT BRANDY 750ML", stock: 5, price: 1450 },
  { name: "CHROME VODKA 750ML", stock: 8, price: 700 },
  { name: "CAPTAIN MORGAN GOLD 750ML", stock: 12, price: 1080 },
  { name: "TRIPLE ACE 250ML", stock: 17, price: 240 },
  { name: "CHROME GIN 750ML", stock: 12, price: 700 },
  { name: "CHROME VODKA 250ML", stock: 24, price: 250 },
  { name: "CHROME GIN 250ML", stock: 26, price: 250 },
  { name: "GORDONS DRY GIN 350ML", stock: 6, price: 1200 },
  { name: "IMPERIAL BLUE 750ML", stock: 4, price: 1100 },
  { name: "JW BLACK LABEL 375 ML", stock: 6, price: 2000 },
  { name: "JACK DANIELS WHISKEY 1 LITRE", stock: 6, price: 3800 },
  { name: "JW DOUBLE BLACK 1 LITRE", stock: 3, price: 6500 },
  { name: "JW RED LABEL 375 ML", stock: 10, price: 1200 },
  { name: "JW RED LABEL 750 ML", stock: 7, price: 2200 },
  { name: "JW RED LABEL 1L", stock: 7, price: 2600 },
  { name: "JACK DANIELS WHISKY 700 ML", stock: 5, price: 3400 },
  { name: "JAGERMEISTER 700 ML", stock: 11, price: 3100 },
  { name: "JAMESON 375 ML", stock: 6, price: 1550 },
  { name: "JAMESON 1 LITRE", stock: 5, price: 3700 },
  { name: "KANE EXTRA 750 ML", stock: 4, price: 670 },
  { name: "KIBAO VODKA 250 ML", stock: 12, price: 260 },
  { name: "KONYAGI 250 ML", stock: 8, price: 300 },
  { name: "JAMESON 750 ML", stock: 5, price: 2900 },
  { name: "KONYAGI 500 ML", stock: 9, price: 700 },
  { name: "KONYAGI 750ML", stock: 2, price: 900 },
  { name: "ORIJIN 250ML", stock: 8, price: 270 },
  { name: "ORIJIN 750 ML", stock: 6, price: 700 },
  { name: "PILSNER LAGER CAN 500ML", stock: 44, price: 240 },
  { name: "REDBULL ENERGY DRINK 250ML", stock: 25, price: 220 },
  { name: "SAVANNA DRY CIDER 330ML", stock: 15, price: 300 },
  { name: "SINGLETON WHISKY 12YRS 700ML", stock: 1, price: 5800 },
  { name: "SMIRNOFF BLACK ICE 330ML", stock: 54, price: 200 },
  { name: "SMIRNOFF ICE GUARANA 330 ML", stock: 59, price: 200 },
  { name: "SMIRNOFF RED 1LITRE", stock: 5, price: 1900 },
  { name: "SOUTHERN COMFORT 700ML", stock: 4, price: 2600 },
  { name: "TUSKER LAGER 500ML", stock: 51, price: 230 },
  { name: "V&A 250 ML", stock: 6, price: 350 },
  { name: "ROBERTSON WINERY RED 750 ML", stock: 3, price: 1200 },
  { name: "VICEROY BRANDY 250 ML", stock: 14, price: 500 },
  { name: "VICEROY 375 ML", stock: 24, price: 730 },
  { name: "VICEROY 750 ML", stock: 12, price: 1450 },
  { name: "WILLIAM LAWSON 1 LITRE", stock: 3, price: 2500 },
  { name: "WILLIAM LAWSON 750 ML", stock: 2, price: 2000 },
  { name: "COUNTY BRAND 250ML", stock: 40, price: 280 },
  { name: "COUNTY BRANDY 750ML", stock: 14, price: 770 },
  { name: "DESPERRADOS BEER 330ML", stock: 13, price: 330 },
  { name: "DROSTDY HOF WHITE 750 ML", stock: 4, price: 1050 },
  { name: "DROSTDY HOF RED 750 ML", stock: 5, price: 1050 },
  { name: "DROSTDY HOF RED 5 LITRES", stock: 1, price: 5100 },
  { name: "DROSTDY HOF WHITE 5 LITRES", stock: 1, price: 5100 },
  { name: "FOUR COUSINS WHITE 750 ML", stock: 11, price: 1050 },
  { name: "SPRITE 500ML", stock: 16, price: 70 },
  { name: "COKE 500ML", stock: 1, price: 70 },
  { name: "KREST 350ML", stock: 3, price: 50 },
  { name: "COKE 350ML", stock: 12, price: 50 },
  { name: "SPRITE 350ML", stock: 1, price: 50 },
  { name: "FANTA BLACKCURRANT 350ML", stock: 12, price: 50 },
  { name: "FANTA ORANGE 350ML", stock: 18, price: 50 },
  { name: "MINUTE MAID APPLE 400ML", stock: 7, price: 80 },
  { name: "MINUTE MAID TROPICAL 400ML", stock: 23, price: 80 },
  { name: "POWER PLAY", stock: 21, price: 70 },
  { name: "PREDATOR 400ML", stock: 10, price: 70 },
  { name: "MINUTE MAID APPLE 1L", stock: 9, price: 160 },
  { name: "MINUTE MAID TROPICAL 1L", stock: 13, price: 160 },
  { name: "SPRITE 1.25L", stock: 1, price: 150 },
  { name: "FANTA ORANGE 1.25L", stock: 4, price: 130 },
  { name: "COKE 1.25L", stock: 3, price: 150 },
  { name: "FANTA PASSION 2L", stock: 7, price: 200 },
  { name: "SPRITE 2L", stock: 5, price: 200 },
  { name: "FANTA BLACKCURRENT 2L", stock: 4, price: 200 },
  { name: "FANTA ORANGE 2L", stock: 5, price: 200 },
  { name: "DASANI 500ML", stock: 17, price: 40 },
  { name: "DASANI 1L", stock: 2, price: 60 },
  { name: "MONSTER GREEN 500ML CAN", stock: 12, price: 230 },
  { name: "4TH STREET WHITE 750ML", stock: 7, price: 1050 },
  { name: "4TH STREET RED 5L", stock: 1, price: 4700 },
  { name: "4TH STREET WHITE 5L", stock: 4, price: 4700 },
  { name: "AMARULA 750ML", stock: 1, price: 2400 },
  { name: "BEST CREAM 750ML", stock: 2, price: 1400 },
  { name: "BLACK & WHITE 375ML", stock: 5, price: 680 },
  { name: "BLACK & WHITE 750ML", stock: 5, price: 1300 },
  { name: "BLACK & WHITE 1L", stock: 5, price: 1750 },
  { name: "CAPRICE SWEET WHITE 1L", stock: 13, price: 1000 },
  { name: "CAPRICE DRY WHITE 1L", stock: 19, price: 1000 },
  { name: "CAPRICE SWEET RED 1L", stock: 1, price: 1000 },
  { name: "CAPRICE DRY RED 1L", stock: 16, price: 1000 },
  { name: "4TH STREET RED 750ML", stock: 4, price: 1050 },
  { name: "GENERAL MEAKINS 250ML", stock: 12, price: 260 },
  { name: "HEINEKEN BOTTLE 330ML", stock: 45, price: 300 },
  { name: "GUINNESS STOUT 500ML CAN", stock: 58, price: 250 },
  { name: "GENERAL MEAKINS 750ML", stock: 2, price: 750 },
  { name: "HEINEKEN CAN 500ML", stock: 40, price: 330 },
  { name: "HUNTERS CHOICE WHISKY 250ML", stock: 14, price: 350 },
  { name: "GRANTS WHISKY 1LT", stock: 6, price: 2400 },
  { name: "HUNTERS CHOICE WHISKY 750ML", stock: 19, price: 1070 },
  { name: "HUNTERS CHOICE WHISKY 350ML", stock: 19, price: 520 },
  { name: "CAPTAIN MORGAN GOLD 250ML", stock: 14, price: 390 },
  { name: "CARIBIA GIN 250ML", stock: 11, price: 290 },
  { name: "CARIBIA GIN 750ML", stock: 13, price: 850 },
  { name: "CASABUENA WHITE 1L", stock: 7, price: 830 },
  { name: "CELLAR CASK WHITE 5L", stock: 4, price: 4150 },
  { name: "CELLAR CASK WHITE 750ML", stock: 6, price: 1200 },
  { name: "CELLAR CASK RED 750ML", stock: 2, price: 1200 },
  { name: "V&A 750ML", stock: 2, price: 900 },
  { name: "KIBAO 350ML", stock: 15, price: 420 },
  { name: "KIBAO 750ML", stock: 2, price: 730 },
  { name: "KC SMOOTH 250ML", stock: 30, price: 300 },
  { name: "TANQUERAY SEVILLA 1 LITRE", stock: 1, price: 3900 },
  { name: "TANQUERAY ROYALE 700 ML", stock: 1, price: 2900 },
  { name: "TANQUERAY NO TEN 750ML", stock: 1, price: 4500 },
  { name: "TANQUERAY DRY GIN 750 ML", stock: 1, price: 2800 },
  { name: "GORDONS DRY TONIC 330 ML", stock: 47, price: 220 },
  { name: "KC COCONUT 250 ML", stock: 17, price: 300 },
  { name: "CHROME VODKA LEMON 250 ML", stock: 15, price: 250 },
  { name: "LEMONADE 330 ML", stock: 48, price: 50 },
  { name: "HUNTERS DRY 330 ML", stock: 31, price: 250 },
  { name: "HUNTERS GOLD 330 ML", stock: 16, price: 250 },
  { name: "KC SMOOTH 350ML", stock: 13, price: 400 },
  { name: "SMIRNOFF VODKA 350ML", stock: 7, price: 680 },
  { name: "KING FISHER 300 ML", stock: 10, price: 250 },
  { name: "BEST VODKA 750 ML", stock: 2, price: 800 },
  { name: "AMARULA 375 ML", stock: 6, price: 1250 },
  { name: "ROBERTSON WHITE 750 ML", stock: 2, price: 1150 },
  { name: "GRANTS WHISKY 350 ML", stock: 9, price: 1000 },
  { name: "AMARULA 1 LITRE", stock: 4, price: 2750 },
  { name: "HENNESSY VS 1 LITRE", stock: 1, price: 9100 },
  { name: "ASCONI SWEET WHITE 750 ML", stock: 2, price: 1750 },
  { name: "FAMOUS GROUSE 1L", stock: 1, price: 2400 },
  { name: "ASCONI RED PASTORAL 750ML", stock: 2, price: 1950 },
  { name: "ALL SEASONS 750ML", stock: 3, price: 1300 },
  { name: "ALL SEASONS 350ML", stock: 6, price: 650 },
  { name: "MYERS RUM 1L", stock: 2, price: 2600 },
  { name: "GRANTS WHISKY 750ML", stock: 4, price: 2100 },
  { name: "DELMONTE MANGO 1L", stock: 24, price: 280 },
  { name: "DELMONTE TROPICAL 1L", stock: 8, price: 280 },
  { name: "DELMONTE APPLE 1L", stock: 9, price: 280 },
  { name: "DELMONTE MIXED BERRIES 1L", stock: 19, price: 280 },
  { name: "OJ 16% 500ML", stock: 17, price: 400 },
  { name: "OLD MONK RUM 750ML", stock: 8, price: 1500 },
  { name: "GORDONS ORANGE 700ML", stock: 1, price: 2400 },
  { name: "MONSTER ENERGY THE DOCTOR 500ML", stock: 5, price: 230 },
  { name: "DELMONTE PASSION 1L", stock: 21, price: 280 },
  { name: "KANE EXTRA 250ML", stock: 15, price: 240 },
  { name: "SAMANTHA SWEET RED", stock: 1, price: 1300 },
  { name: "GIBSONS DRY GIN 700ML", stock: 3, price: 1600 },
  { name: "ROBERTSON 1.5L WHITE", stock: 2, price: 2100 },
  { name: "JACOBS CRISP ROSE 750ML", stock: 2, price: 1600 },
  { name: "PIERRE MARCEL SWEET WHITE 750ML", stock: 6, price: 1400 },
  { name: "GORDONS PINK AND TONIC", stock: 62, price: 220 },
];

// Generate products with IDs
export const products: Product[] = rawProducts.map((item, index) => {
  const category = categorizeProduct(item.name);
  const size = extractSize(item.name);
  const cleanName = cleanProductName(item.name);
  
  // Create some random deals for last minute section (roughly 15% of products)
  const isLastMinuteDeal = Math.random() < 0.15 && item.stock > 0;
  const discountPercent = isLastMinuteDeal ? Math.floor(Math.random() * 15) + 10 : undefined;
  const originalPrice = isLastMinuteDeal 
    ? Math.round(item.price / (1 - (discountPercent || 0) / 100))
    : undefined;
  
  return {
    id: `product-${index + 1}`,
    name: cleanName,
    category,
    price: item.price,
    originalPrice,
    size,
    stock: item.stock,
    isLastMinuteDeal,
    discountPercent,
    description: `Premium ${category.replace(/-/g, ' ')} - ${size}`,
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
    p.description?.toLowerCase().includes(lowerQuery)
  );
}
