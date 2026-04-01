import { Plus, Minus, ShoppingCart, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Product } from '@/data/products';
import { useCart } from '@/contexts/CartContext';
import { getCategoryImage } from '@/lib/categoryImages';
import { cn } from '@/lib/utils';

interface ProductQuickViewProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

export function ProductQuickView({ product, open, onClose }: ProductQuickViewProps) {
  const { items, addItem, updateQuantity } = useCart();

  if (!product) return null;

  const cartItem = items.find(item => item.product.id === product.id);
  const quantity = cartItem?.quantity || 0;
  const isOutOfStock = product.stock <= 0;
  const maxReached = quantity >= product.stock;
  const categoryImage = getCategoryImage(product.category);
  const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;

  const handleAdd = () => {
    if (!isOutOfStock && !maxReached) addItem(product);
  };

  const handleDecrease = () => {
    if (quantity > 0) updateQuantity(product.id, quantity - 1);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden bg-card border-border">
        <div className="relative">
          <img
            src={categoryImage}
            alt={product.name}
            className="w-full h-56 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
          {product.discountPercent && (
            <span className="absolute top-3 left-3 badge-discount">
              -{product.discountPercent}% OFF
            </span>
          )}
        </div>

        <div className="p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-foreground">{product.name}</DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="capitalize">{product.category.replace('-', ' ')}</span>
            <span>•</span>
            <span>{product.size}</span>
            {product.stock > 0 ? (
              <>
                <span>•</span>
                <span className={cn(product.stock <= 5 ? 'text-gold' : 'text-success')}>
                  {product.stock <= 5 ? `Only ${product.stock} left` : 'In Stock'}
                </span>
              </>
            ) : (
              <>
                <span>•</span>
                <span className="text-destructive">Out of Stock</span>
              </>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-gold">{formatPrice(product.price)}</span>
            {product.originalPrice && (
              <span className="text-lg text-muted-foreground line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Add to Cart */}
          {isOutOfStock ? (
            <Button disabled className="w-full h-12" variant="outline">Out of Stock</Button>
          ) : quantity === 0 ? (
            <Button
              className="w-full h-12 bg-gradient-to-r from-gold to-accent text-primary-foreground hover:opacity-90 text-base"
              onClick={handleAdd}
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Add to Cart
            </Button>
          ) : (
            <div className="flex items-center justify-between bg-muted/50 rounded-lg p-2">
              <Button size="icon" variant="ghost" className="h-10 w-10" onClick={handleDecrease}>
                <Minus className="w-4 h-4" />
              </Button>
              <span className="font-semibold text-lg text-foreground">{quantity}</span>
              <Button
                size="icon"
                variant="ghost"
                className={cn("h-10 w-10", maxReached && "opacity-50")}
                onClick={handleAdd}
                disabled={maxReached}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
