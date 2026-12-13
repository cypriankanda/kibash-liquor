import { useState, useMemo, useEffect } from 'react';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { BackToTop } from '@/components/BackToTop';
import { ProductQuickView } from '@/components/ProductQuickView';
import { RecentlyViewed } from '@/components/RecentlyViewed';
import { CategoryTabs } from '@/components/CategoryTabs';
import { ProductCard } from '@/components/ProductCard';
import { LastMinuteDeals } from '@/components/LastMinuteDeals';
import { MobileCartBar } from '@/components/MobileCartBar';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { 
  products, 
  ProductCategory,
  categoryLabels
} from '@/data/products';
import type { Product } from '@/data/products';
import { apiRequest } from '@/lib/api';
import { Package, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type SortOption = 'default' | 'price-low' | 'price-high' | 'name-az' | 'name-za';

export default function Index() {
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>('all');
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(products);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [showOutOfStock, setShowOutOfStock] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<import('@/data/products').Product | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ products: Array<Record<string, unknown>> }>('/api/products')
      .then(({ products: rows }) => {
        if (!active) return;
        setCatalogProducts(rows.map((row) => ({
          id: String(row.id),
          name: String(row.name),
          category: String(row.category) as ProductCategory,
          price: Number(row.price),
          originalPrice: row.original_price == null ? undefined : Number(row.original_price),
          size: String(row.size || ''),
          stock: Number(row.stock),
          image: typeof row.image_url === 'string' ? row.image_url : undefined,
          description: typeof row.description === 'string' ? row.description : undefined,
          isLastMinuteDeal: Boolean(row.is_last_minute_deal),
          discountPercent: row.discount_percentage == null ? undefined : Number(row.discount_percentage),
        })));
      })
      .catch((error) => console.error('Could not load live product inventory:', error));
    return () => { active = false; };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase();
    let result = query ? catalogProducts.filter((product) =>
      product.name.toLowerCase().includes(query)
      || product.category.includes(query)
      || product.size.toLowerCase().includes(query)
      || product.description?.toLowerCase().includes(query)
    ) : [...catalogProducts];
    
    if (!showOutOfStock) {
      result = result.filter(p => p.stock > 0);
    }
    
    if (activeCategory !== 'all') {
      result = result.filter(p => p.category === activeCategory);
    }

    // Sort
    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'name-az':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-za':
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
      default:
        // In-stock first, then by stock quantity
        result.sort((a, b) => {
          if (a.stock > 0 && b.stock === 0) return -1;
          if (a.stock === 0 && b.stock > 0) return 1;
          return b.stock - a.stock;
        });
    }
    
    return result;
  }, [catalogProducts, activeCategory, searchQuery, sortBy, showOutOfStock]);

  const categoryCounts = useMemo(() => {
    const source = showOutOfStock ? catalogProducts : catalogProducts.filter(p => p.stock > 0);
    const counts: Record<ProductCategory | 'all', number> = {
      all: source.length,
      whiskey: 0, vodka: 0, gin: 0, beer: 0, wine: 0, brandy: 0,
      rum: 0, 'cream-liqueur': 0, cider: 0, 'ready-to-drink': 0,
      'soft-drinks': 0, mixers: 0,
    };
    source.forEach(p => { counts[p.category]++; });
    return counts;
  }, [catalogProducts, showOutOfStock]);

  const featuredProducts = [...catalogProducts].filter((product) => product.stock >= 10).sort((a, b) => b.stock - a.stock).slice(0, 8);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setActiveCategory('all');
    
    const productsSection = document.getElementById('products');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header onSearch={handleSearch} />
      
      <main>
        <HeroSection />
        
        <div className="container">
          {/* Last Minute Deals */}
          <LastMinuteDeals deals={catalogProducts.filter((product) => product.isLastMinuteDeal && product.stock > 0)} />

          {/* Featured Products */}
          {!searchQuery && activeCategory === 'all' && sortBy === 'default' && (
            <section className="py-8">
              <h2 className="font-serif text-2xl font-bold text-foreground mb-6">
                Featured Products
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {featuredProducts.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />
                ))}
              </div>
            </section>
          )}

          {/* All Products */}
          <section id="products" className="py-8">
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <h2 className="font-serif text-2xl font-bold text-foreground">
                  {searchQuery 
                    ? `Search Results for "${searchQuery}"`
                    : activeCategory === 'all' 
                      ? 'All Drinks' 
                      : categoryLabels[activeCategory]
                  }
                </h2>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm text-muted-foreground">
                    {filteredProducts.length} products
                  </span>
                  
                  {/* Sort Selector */}
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                    <SelectTrigger className="w-[160px] h-9 text-sm">
                      <ArrowUpDown className="w-3 h-3 mr-1" />
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="price-low">Price: Low → High</SelectItem>
                      <SelectItem value="price-high">Price: High → Low</SelectItem>
                      <SelectItem value="name-az">Name: A → Z</SelectItem>
                      <SelectItem value="name-za">Name: Z → A</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Show out of stock toggle */}
                  <Button
                    variant={showOutOfStock ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setShowOutOfStock(!showOutOfStock)}
                    className={showOutOfStock ? 'bg-gradient-to-r from-gold to-accent text-primary-foreground' : ''}
                  >
                    {showOutOfStock ? 'All Items' : 'In Stock Only'}
                  </Button>
                </div>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="mb-6">
              <CategoryTabs
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                categoryCounts={categoryCounts}
              />
            </div>

            {/* Products Grid */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                  <Package className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-lg mb-2">No products found</h3>
                <p className="text-muted-foreground text-sm">
                  Try a different search term or category
                </p>
              </div>
            )}
          </section>
          {/* Recently Viewed */}
          <RecentlyViewed />
        </div>
      </main>

      {/* Quick View Modal */}
      <ProductQuickView
        product={quickViewProduct}
        open={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
      <footer className="border-t border-border bg-muted/20 py-8 mt-12">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold to-accent flex items-center justify-center">
                  <span className="font-serif font-bold text-primary-foreground">B</span>
                </div>
                <span className="font-serif font-bold text-foreground">Kibanda Liquor Store</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Ngong Town's finest selection of premium spirits.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                📍 Delivery: KES 100 within Ngong area | Free pickup available
              </p>
            </div>
            <div className="text-sm text-muted-foreground md:text-right">
              <p>© {new Date().getFullYear()} Kibash Ventures LTD. All rights reserved.</p>
              <p className="mt-1">Drink Responsibly. Must be 18+ to purchase.</p>
              <div className="mt-3 pt-3 border-t border-border/50">
                <p className="text-xs">Developed by <span className="text-foreground font-medium">Cyprian Kanda</span></p>
                <p className="text-xs mt-1">📞 0714714405 | ✉️ cyprianboit@gmail.com</p>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* WhatsApp Button */}
      <WhatsAppButton />

      {/* Back to Top */}
      <BackToTop />

      {/* Mobile Cart Bar */}
      <MobileCartBar />
    </div>
  );
}
