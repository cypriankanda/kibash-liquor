import { useNavigate } from 'react-router-dom';
import { Plus, Minus, Trash2, ShoppingBag, Package, Truck, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCart, DeliveryOption } from '@/contexts/CartContext';
import { cn } from '@/lib/utils';

export function CartDrawer() {
  const navigate = useNavigate();
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    subtotal,
    deliveryFee,
    total,
    totalSavings,
    itemCount,
  } = useCart();
  const { deliveryOption, setDeliveryOption } = useCart();

  const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <Sheet open={isOpen} onOpenChange={closeCart}>
      <SheetContent className="w-full sm:max-w-lg bg-background border-border flex flex-col">
        <SheetHeader className="space-y-0 pb-4 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-serif text-xl flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-gold" />
              Your Cart
              {itemCount > 0 && (
                <span className="text-sm font-normal text-muted-foreground">
                  ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                </span>
              )}
            </SheetTitle>
          </div>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <ShoppingBag className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Your cart is empty</h3>
            <p className="text-muted-foreground text-sm mb-6">
              Add some drinks to get started!
            </p>
            <Button
              onClick={closeCart}
              className="bg-gradient-to-r from-gold to-accent text-primary-foreground"
            >
              Continue Shopping
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4 py-4">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex gap-3 p-3 rounded-lg bg-muted/30 border border-border/50"
                  >
                    {/* Product Image */}
                    <div className="w-16 h-16 rounded-md bg-muted/50 flex items-center justify-center shrink-0">
                      <Package className="w-8 h-8 text-muted-foreground/50" />
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-medium text-sm text-foreground truncate">
                            {item.product.name}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {item.product.size}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => removeItem(item.product.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-1 bg-background rounded-md border border-border/50">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                              "h-7 w-7",
                              item.quantity >= item.product.stock && "opacity-50"
                            )}
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stock}
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="font-semibold text-gold text-sm">
                            {formatPrice(item.product.price * item.quantity)}
                          </p>
                          {item.product.originalPrice && (
                            <p className="text-xs text-muted-foreground line-through">
                              {formatPrice(item.product.originalPrice * item.quantity)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Cart Summary */}
            <div className="border-t border-border pt-4 space-y-3">
              {/* Delivery Option */}
              <div className="space-y-2">
                <p className="text-sm font-medium">Delivery Option</p>
                <RadioGroup
                  value={deliveryOption}
                  onValueChange={(v) => setDeliveryOption(v as DeliveryOption)}
                  className="flex gap-2"
                >
                  <label
                    className={cn(
                      "flex-1 flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all text-sm",
                      deliveryOption === 'delivery'
                        ? "border-gold bg-gold/5"
                        : "border-border hover:border-gold/50"
                    )}
                  >
                    <RadioGroupItem value="delivery" id="cart-delivery" className="sr-only" />
                    <Truck className="w-4 h-4 text-gold" />
                    <div>
                      <p className="font-medium">Delivery</p>
                      <p className="text-xs text-muted-foreground">KES 100</p>
                    </div>
                  </label>
                  <label
                    className={cn(
                      "flex-1 flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all text-sm",
                      deliveryOption === 'pickup'
                        ? "border-gold bg-gold/5"
                        : "border-border hover:border-gold/50"
                    )}
                  >
                    <RadioGroupItem value="pickup" id="cart-pickup" className="sr-only" />
                    <Store className="w-4 h-4 text-gold" />
                    <div>
                      <p className="font-medium">Pickup</p>
                      <p className="text-xs text-muted-foreground">FREE</p>
                    </div>
                  </label>
                </RadioGroup>
              </div>

              <Separator />

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatPrice(subtotal)}</span>
              </div>

              {totalSavings > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-success">You're saving</span>
                  <span className="text-success font-medium">-{formatPrice(totalSavings)}</span>
                </div>
              )}

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery</span>
                <span className={cn("font-medium", deliveryFee === 0 && "text-gold")}>
                  {deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee)}
                </span>
              </div>

              <Separator />

              <div className="flex justify-between">
                <span className="font-semibold text-lg">Total</span>
                <span className="font-bold text-xl text-gradient-gold">{formatPrice(total)}</span>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {deliveryOption === 'delivery' 
                  ? 'Delivery within Ngong area (KES 100)' 
                  : 'Pick up from our store in Ngong Town'}
              </p>

              <Button
                className="w-full h-12 bg-gradient-to-r from-gold to-accent text-primary-foreground text-base font-semibold hover:opacity-90"
                onClick={handleCheckout}
              >
                Proceed to Checkout
              </Button>

              <Button
                variant="outline"
                className="w-full"
                onClick={closeCart}
              >
                Continue Shopping
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
