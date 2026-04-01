import { useMemo } from 'react';
import { Clock } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { products, Product } from '@/data/products';

const RECENTLY_VIEWED_KEY = 'kibash-recently-viewed';
const MAX_RECENT = 8;

export function addToRecentlyViewed(productId: string) {
  try {
    const ids: string[] = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
    const filtered = ids.filter(id => id !== productId);
    filtered.unshift(productId);
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(filtered.slice(0, MAX_RECENT)));
  } catch {}
}

export function RecentlyViewed() {
  const recentProducts = useMemo(() => {
    try {
      const ids: string[] = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
      return ids
        .map(id => products.find(p => p.id === id))
        .filter((p): p is Product => !!p)
        .slice(0, 4);
    } catch {
      return [];
    }
  }, []);

  if (recentProducts.length === 0) return null;

  return (
    <section className="py-8">
      <h2 className="font-serif text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <Clock className="w-5 h-5 text-gold" />
        Recently Viewed
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {recentProducts.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
