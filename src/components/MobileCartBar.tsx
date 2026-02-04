import { Link } from 'react-router-dom';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';

export function MobileCartBar() {
  const { itemCount, total, toggleCart } = useCart();

  if (itemCount === 0) return null;

  const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-card border-t border-border bottom-bar-shadow">
      <div className="flex items-center justify-between p-3 gap-3">
        {/* Cart info */}
        <button
          onClick={toggleCart}
          className="flex items-center gap-3 flex-1 min-w-0"
        >
          <div className="relative">
            <ShoppingCart className="w-6 h-6 text-gold" />
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-r from-gold to-accent text-primary-foreground text-xs font-bold flex items-center justify-center">
              {itemCount}
            </span>
          </div>
          <div className="text-left min-w-0">
            <p className="text-xs text-muted-foreground">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </p>
            <p className="font-bold text-foreground truncate">
              {formatPrice(total)}
            </p>
          </div>
        </button>

        {/* Checkout button */}
        <Button
          asChild
          size="sm"
          className="h-10 px-4 bg-gradient-to-r from-gold to-accent text-primary-foreground font-semibold hover:opacity-90 shrink-0"
        >
          <Link to="/checkout" className="flex items-center gap-2">
            Checkout
            <ArrowRight className="w-4 h-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
