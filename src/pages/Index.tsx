import { useState, useMemo } from 'react';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { CategoryTabs } from '@/components/CategoryTabs';
import { ProductCard } from '@/components/ProductCard';
import { LastMinuteDeals } from '@/components/LastMinuteDeals';
import { MobileCartBar } from '@/components/MobileCartBar';
import { 
  products, 
  getFeaturedProducts,
  ProductCategory,
  categoryLabels,
  searchProducts
} from '@/data/products';
import { Package } from 'lucide-react';

export default function Index() {
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    let result = products.filter(p => p.stock > 0);
    
    if (searchQuery) {
      result = searchProducts(searchQuery);
    }
    
    if (activeCategory !== 'all') {
      result = result.filter(p => p.category === activeCategory);
    }
    
    return result;
  }, [activeCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<ProductCategory | 'all', number> = {
      all: products.filter(p => p.stock > 0).length,
      whiskey: 0,
      vodka: 0,
      gin: 0,
      beer: 0,
      wine: 0,
      brandy: 0,
      rum: 0,
      'cream-liqueur': 0,
      cider: 0,
      'ready-to-drink': 0,
      'soft-drinks': 0,
      mixers: 0,
    };

    products.filter(p => p.stock > 0).forEach(p => {
      counts[p.category]++;
    });

    return counts;
  }, []);

  const featuredProducts = getFeaturedProducts();

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setActiveCategory('all');
    
    // Scroll to products section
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
          <LastMinuteDeals />

          {/* Featured Products */}
          {!searchQuery && activeCategory === 'all' && (
            <section className="py-8">
              <h2 className="font-serif text-2xl font-bold text-foreground mb-6">
                Featured Products
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {featuredProducts.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* All Products */}
          <section id="products" className="py-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <h2 className="font-serif text-2xl font-bold text-foreground">
                {searchQuery 
                  ? `Search Results for "${searchQuery}"`
                  : activeCategory === 'all' 
                    ? 'All Drinks' 
                    : categoryLabels[activeCategory]
                }
              </h2>
              <span className="text-sm text-muted-foreground">
                {filteredProducts.length} products available
              </span>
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
                  <ProductCard key={product.id} product={product} />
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
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/20 py-8 mt-12">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold to-accent flex items-center justify-center">
                  <span className="font-serif font-bold text-primary-foreground">K</span>
                </div>
                <span className="font-serif font-bold text-foreground">Kibash Liquor Store</span>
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

      {/* Mobile Cart Bar */}
      <MobileCartBar />
    </div>
  );
}
