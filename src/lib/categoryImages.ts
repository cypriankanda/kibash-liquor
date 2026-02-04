// Category image imports
import whiskeyImg from '@/assets/categories/whiskey.jpg';
import vodkaImg from '@/assets/categories/vodka.jpg';
import ginImg from '@/assets/categories/gin.jpg';
import beerImg from '@/assets/categories/beer.jpg';
import wineImg from '@/assets/categories/wine.jpg';
import brandyImg from '@/assets/categories/brandy.jpg';
import rumImg from '@/assets/categories/rum.jpg';
import creamLiqueurImg from '@/assets/categories/cream-liqueur.jpg';
import ciderImg from '@/assets/categories/cider.jpg';
import readyToDrinkImg from '@/assets/categories/ready-to-drink.jpg';

import type { ProductCategory } from '@/data/products';

export const categoryImages: Record<ProductCategory, string> = {
  whiskey: whiskeyImg,
  vodka: vodkaImg,
  gin: ginImg,
  beer: beerImg,
  wine: wineImg,
  brandy: brandyImg,
  rum: rumImg,
  'cream-liqueur': creamLiqueurImg,
  cider: ciderImg,
  'ready-to-drink': readyToDrinkImg,
  'soft-drinks': readyToDrinkImg, // Use same image as fallback
  mixers: readyToDrinkImg, // Use same image as fallback
};

export function getCategoryImage(category: ProductCategory): string {
  return categoryImages[category] || readyToDrinkImg;
}
