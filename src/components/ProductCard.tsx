import { Plus, Minus, ShoppingCart, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Product } from '@/data/products';
import { useCart } from '@/contexts/CartContext';
import { cn } from '@/lib/utils';
import { getCategoryImage } from '@/lib/categoryImages';
import { addToRecentlyViewed } from '@/components/RecentlyViewed';

interface ProductCardProps {
  product: Product;
  featured?: boolean;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, featured = false, onQuickView }: ProductCardProps) {
  const { items, addItem, updateQuantity } = useCart();
  
  const cartItem = items.find(item => item.product.id === product.id);
  const quantity = cartItem?.quantity || 0;
  const isOutOfStock = product.stock <= 0;
  const maxReached = quantity >= product.stock;
  const categoryImage = getCategoryImage(product.category);

  const handleAdd = () => {
    if (!isOutOfStock && !maxReached) {
      addItem(product);
    }
  };

  const handleDecrease = () => {
    if (quantity > 0) {
      updateQuantity(product.id, quantity - 1);
    }
  };

  const formatPrice = (price: number) => {
    return `KES ${price.toLocaleString()}`;
  };

  return (
    <div 
      className={cn(
        "group relative bg-card rounded-xl overflow-hidden card-hover",
        "border border-border/50 hover:border-gold/30",
        featured && "md:col-span-2 md:row-span-2",
        isOutOfStock && "opacity-60"
      )}
    >
      {/* Discount Badge */}
      {product.discountPercent && (
        <div className="absolute top-3 left-3 z-10 badge-discount">
          -{product.discountPercent}% OFF
        </div>
      )}

      {/* Stock indicator */}
      {product.stock <= 5 && product.stock > 0 && (
        <div className="absolute top-3 right-3 z-10 px-2 py-0.5 text-xs font-medium rounded-full bg-gold/20 text-gold border border-gold/30">
          Only {product.stock} left
        </div>
      )}

      {isOutOfStock && (
        <div className="absolute top-3 right-3 z-10 px-2 py-0.5 text-xs font-medium rounded-full bg-destructive/20 text-destructive border border-destructive/30">
          Out of Stock
        </div>
      )}

      {/* Product Image Area */}
      <div className={cn(
        "relative overflow-hidden",
        featured ? "h-48 md:h-64" : "h-40"
      )}>
        <img 
          src={categoryImage} 
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent" />
        
        {/* Quick view + add buttons on hover */}
        <div className="absolute bottom-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300">
          {onQuickView && (
            <Button
              size="icon"
              variant="secondary"
              className="h-8 w-8 bg-background/80 backdrop-blur-sm shadow-lg"
              onClick={(e) => {
                e.stopPropagation();
                addToRecentlyViewed(product.id);
                onQuickView(product);
              }}
            >
              <Eye className="w-3.5 h-3.5" />
            </Button>
          )}
          {!isOutOfStock && quantity === 0 && (
            <Button
              size="icon"
              className="h-8 w-8 bg-gradient-to-r from-gold to-accent text-primary-foreground hover:scale-105 shadow-lg"
              onClick={handleAdd}
            >
              <Plus className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <h3 className={cn(
              "font-semibold text-foreground truncate",
              featured ? "text-lg" : "text-sm"
            )}>
              {product.name}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {product.size}
            </p>
          </div>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2 mb-3">
          <span className={cn(
            "font-bold text-gold",
            featured ? "text-xl" : "text-lg"
          )}>
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Add to Cart / Quantity Controls */}
        {isOutOfStock ? (
          <Button disabled className="w-full" variant="outline">
            Out of Stock
          </Button>
        ) : quantity === 0 ? (
          <Button 
            className="w-full bg-gradient-to-r from-gold to-accent text-primary-foreground hover:opacity-90"
            onClick={handleAdd}
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            Add to Cart
          </Button>
        ) : (
          <div className="flex items-center justify-between bg-muted/50 rounded-lg p-1">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 hover:bg-background"
              onClick={handleDecrease}
            >
              <Minus className="w-4 h-4" />
            </Button>
            <span className="font-semibold text-foreground min-w-[2rem] text-center">
              {quantity}
            </span>
            <Button
              size="icon"
              variant="ghost"
              className={cn(
                "h-8 w-8",
                maxReached ? "opacity-50 cursor-not-allowed" : "hover:bg-background"
              )}
              onClick={handleAdd}
              disabled={maxReached}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
