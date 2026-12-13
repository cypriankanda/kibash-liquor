import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, User, Mail, FileText, CreditCard, Banknote, Package, CheckCircle, Loader2, Truck, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { useCart, DeliveryOption } from '@/contexts/CartContext';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { createOrder, initiatePayment, initiatePaystackCardPayment, verifyPaystackCardPayment, getOrderStatus, markPaymentFailed } from '@/lib/orders';

type PaymentMethod = 'MPESA' | 'PAYSTACK_CARD' | 'COD';

interface CheckoutForm {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

export default function Checkout() {
  const { items, subtotal, total, totalSavings, clearCart, deliveryOption, setDeliveryOption, deliveryFee } = useCart();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MPESA');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [isVerifyingCard, setIsVerifyingCard] = useState(false);
  
  const [form, setForm] = useState<CheckoutForm>({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  });

  const [errors, setErrors] = useState<Partial<CheckoutForm>>({});

  const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;

  useEffect(() => {
    const reference = searchParams.get('reference');
    if (!reference || isVerifyingCard) return;
    setIsVerifyingCard(true);
    void verifyPaystackCardPayment(reference).then((result) => {
      if (result.success) {
        setOrderNumber(result.orderReference || reference);
        setOrderComplete(true);
        clearCart();
        toast({ title: 'Payment Successful!', description: 'Your card payment has been confirmed.' });
      } else {
        toast({ title: 'Payment not confirmed', description: result.error || 'Please contact us if you were charged.', variant: 'destructive' });
      }
      setSearchParams({}, { replace: true });
      setIsVerifyingCard(false);
    });
  }, [searchParams, isVerifyingCard, clearCart, toast, setSearchParams]);

  // Poll for payment status when awaiting MPESA payment
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (awaitingPayment && currentOrderId) {
      interval = setInterval(async () => {
        const status = await getOrderStatus(currentOrderId);
        
        if (status) {
          if (status.paymentStatus === 'PAID') {
            setAwaitingPayment(false);
            setOrderComplete(true);
            clearCart();
            toast({
              title: 'Payment Successful!',
              description: 'Your MPESA payment has been confirmed.',
            });
          } else if (status.paymentStatus === 'FAILED') {
            setAwaitingPayment(false);
            setIsProcessing(false);
            toast({
              title: 'Payment Failed',
              description: 'The MPESA payment was not completed. Please try again.',
              variant: 'destructive',
            });
          }
        }
      }, 3000); // Poll every 3 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [awaitingPayment, currentOrderId, clearCart, toast]);

  const validateForm = () => {
    const newErrors: Partial<CheckoutForm> = {};
    
    if (!form.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    
    if (!form.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^(?:\+254|0)[17]\d{8}$/.test(form.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Enter a valid Kenyan phone number';
    }
    
    if (paymentMethod === 'PAYSTACK_CARD' && !form.email.trim()) {
      newErrors.email = 'Email is required for card payment';
    } else if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Enter a valid email address';
    }
    
    if (!form.address.trim()) {
      // Only require address for delivery, not pickup
      if (deliveryOption === 'delivery') {
        newErrors.address = 'Delivery address is required';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        title: 'Please fix the errors',
        description: 'Some required fields are missing or invalid.',
        variant: 'destructive',
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: 'Cart is empty',
        description: 'Please add items to your cart before checkout.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Create order in database
      const { order, error: orderError } = await createOrder({
        customerName: form.fullName,
        phoneNumber: form.phone,
        email: form.email || undefined,
        addressText: form.address,
        paymentMethod: paymentMethod,
        notes: form.notes || undefined,
        items: items,
        deliveryOption,
      });

      if (orderError || !order) {
        throw new Error(orderError?.message || 'Failed to create order');
      }

      setOrderNumber(order.order_reference);
      setCurrentOrderId(order.id);
      const orderTotal = order.total_amount;

      if (paymentMethod === 'MPESA') {
        // Initiate STK Push
        toast({
          title: 'MPESA Request Sent',
          description: 'Please check your phone and enter your MPESA PIN to complete payment.',
        });

        const { success, error: paymentError } = await initiatePayment(
          order.id,
          orderTotal,
          form.phone,
          form.fullName
        );

        if (!success) {
          toast({
            title: 'Payment initiation failed',
            description: paymentError || 'Could not send STK push. Please try again.',
            variant: 'destructive',
          });
          setIsProcessing(false);
          return;
        }

        // Start polling for payment status
        setAwaitingPayment(true);
      } else if (paymentMethod === 'PAYSTACK_CARD') {
        const { authorizationUrl, error: paymentError } = await initiatePaystackCardPayment(order.id);
        if (!authorizationUrl) throw new Error(paymentError || 'Could not start card payment.');
        window.location.assign(authorizationUrl);
      } else {
        // Cash on Delivery - order is complete
        setOrderComplete(true);
        clearCart();
        toast({
          title: 'Order Placed!',
          description: 'Your order has been placed successfully. Pay on delivery.',
        });
      }
      
    } catch (error) {
      console.error('Checkout error:', error);
      toast({
        title: 'Order failed',
        description: (error as Error).message || 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
      setIsProcessing(false);
    }
  };

  if (isVerifyingCard) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-gold animate-spin mx-auto mb-4" />
          <h1 className="font-serif text-2xl font-bold text-foreground">Confirming card payment</h1>
          <p className="text-muted-foreground mt-2">Please wait while we verify your payment with Paystack.</p>
        </div>
      </div>
    );
  }

  // Awaiting MPESA payment screen
  if (awaitingPayment) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
            <Loader2 className="w-10 h-10 text-success animate-spin" />
          </div>
          
          <h1 className="font-serif text-2xl font-bold text-foreground mb-2">
            Awaiting MPESA Payment
          </h1>
          
          <p className="text-muted-foreground mb-4">
            Please check your phone and enter your MPESA PIN to complete the payment.
          </p>

          <div className="bg-card border border-border rounded-lg p-4 mb-6">
            <p className="text-sm text-muted-foreground mb-1">Order Number</p>
            <p className="font-mono font-bold text-xl text-gold">{orderNumber}</p>
            <p className="text-sm text-muted-foreground mt-2">Amount: {formatPrice(total)}</p>
          </div>

          <p className="text-xs text-muted-foreground">
            This page will automatically update once payment is confirmed.
          </p>

          <Button
            variant="outline"
            className="mt-4"
            onClick={async () => {
              // Mark payment as failed when user cancels
              if (currentOrderId) {
                await markPaymentFailed(currentOrderId);
              }
              setAwaitingPayment(false);
              setIsProcessing(false);
              toast({
                title: 'Payment Cancelled',
                description: 'The payment has been cancelled. You can try again.',
              });
            }}
          >
            Cancel & Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (orderComplete) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>
          
          <h1 className="font-serif text-3xl font-bold text-foreground mb-2">
            Order Confirmed!
          </h1>
          
          <p className="text-muted-foreground mb-6">
            Thank you for your order. We'll deliver your items soon.
          </p>

          <div className="bg-card border border-border rounded-lg p-4 mb-6">
            <p className="text-sm text-muted-foreground mb-1">Order Number</p>
            <p className="font-mono font-bold text-xl text-gold">{orderNumber}</p>
          </div>

          <div className="space-y-3">
            <Button asChild className="w-full bg-gradient-to-r from-gold to-accent text-primary-foreground">
              <Link to="/">Continue Shopping</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-6">
            <Package className="w-10 h-10 text-muted-foreground" />
          </div>
          
          <h1 className="font-serif text-2xl font-bold text-foreground mb-2">
            Your cart is empty
          </h1>
          
          <p className="text-muted-foreground mb-6">
            Add some items to your cart to checkout.
          </p>

          <Button asChild className="bg-gradient-to-r from-gold to-accent text-primary-foreground">
            <Link to="/">Browse Products</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="container flex items-center h-14 gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Back to Shop</span>
          </Link>
          <div className="flex-1 text-center">
            <h1 className="font-serif text-lg font-semibold">Checkout</h1>
          </div>
          <div className="w-20" />
        </div>
      </header>

      <main className="container py-6">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Checkout Form */}
          <div>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Delivery Information */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="font-serif text-xl font-semibold mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-gold" />
                  Delivery Information
                </h2>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="fullName" className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Full Name *
                    </Label>
                    <Input
                      id="fullName"
                      placeholder="John Doe"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className={cn(errors.fullName && "border-destructive")}
                    />
                    {errors.fullName && (
                      <p className="text-xs text-destructive mt-1">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="phone" className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      Phone Number (MPESA) *
                    </Label>
                    <Input
                      id="phone"
                      placeholder="0712 345 678"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={cn(errors.phone && "border-destructive")}
                    />
                    {errors.phone && (
                      <p className="text-xs text-destructive mt-1">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="email" className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      Email {paymentMethod === 'PAYSTACK_CARD' ? '*' : '(optional)'}
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={cn(errors.email && "border-destructive")}
                    />
                    {errors.email && (
                      <p className="text-xs text-destructive mt-1">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="address" className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Delivery Address *
                    </Label>
                    <Textarea
                      id="address"
                      placeholder="Enter your full address in Ngong Town..."
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className={cn(errors.address && "border-destructive")}
                      rows={3}
                    />
                    {errors.address && (
                      <p className="text-xs text-destructive mt-1">{errors.address}</p>
                    )}
                    <p className="text-xs text-gold mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Delivery fee: KES 100 within Ngong area
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="notes" className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Delivery Notes (optional)
                    </Label>
                    <Textarea
                      id="notes"
                      placeholder="E.g., Call on arrival, gate code, etc."
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      rows={2}
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="font-serif text-xl font-semibold mb-4 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-gold" />
                  Delivery & Payment
                </h2>

                {/* Delivery Option */}
                <div className="mb-6">
                  <p className="text-sm font-medium mb-3">How would you like to receive your order?</p>
                  <RadioGroup
                    value={deliveryOption}
                    onValueChange={(v) => setDeliveryOption(v as DeliveryOption)}
                    className="grid grid-cols-2 gap-3"
                  >
                    <label
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-lg border cursor-pointer transition-all text-center",
                        deliveryOption === 'delivery'
                          ? "border-gold bg-gold/5"
                          : "border-border hover:border-gold/50"
                      )}
                    >
                      <RadioGroupItem value="delivery" id="checkout-delivery" className="sr-only" />
                      <Truck className="w-6 h-6 text-gold" />
                      <div>
                        <p className="font-semibold">Delivery</p>
                        <p className="text-xs text-muted-foreground">KES 100</p>
                      </div>
                    </label>
                    <label
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-lg border cursor-pointer transition-all text-center",
                        deliveryOption === 'pickup'
                          ? "border-gold bg-gold/5"
                          : "border-border hover:border-gold/50"
                      )}
                    >
                      <RadioGroupItem value="pickup" id="checkout-pickup" className="sr-only" />
                      <Store className="w-6 h-6 text-gold" />
                      <div>
                        <p className="font-semibold">Pickup</p>
                        <p className="text-xs text-muted-foreground">FREE</p>
                      </div>
                    </label>
                  </RadioGroup>
                  {deliveryOption === 'pickup' && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      📍 Pick up from our store in Ngong Town
                    </p>
                  )}
                </div>

                <Separator className="mb-4" />

                <p className="text-sm font-medium mb-3">Choose a payment method</p>
                <RadioGroup
                  value={paymentMethod}
                  onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                  className="space-y-3"
                >
                  <label
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all",
                      paymentMethod === 'MPESA'
                        ? "border-gold bg-gold/5"
                        : "border-border hover:border-gold/50"
                    )}
                  >
                    <RadioGroupItem value="MPESA" id="mpesa" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-success">Pay Now (M-PESA)</span>
                        <span className="text-xs bg-success/20 text-success px-2 py-0.5 rounded-full">
                          Recommended
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        Pay now via MPESA STK Push
                      </p>
                    </div>
                  </label>

                  <label
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all",
                      paymentMethod === 'PAYSTACK_CARD' ? "border-gold bg-gold/5" : "border-border hover:border-gold/50"
                    )}
                  >
                    <RadioGroupItem value="PAYSTACK_CARD" id="paystack-card" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-gold" />
                        <span className="font-semibold">Visa / Mastercard</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">Secure card checkout powered by Paystack</p>
                    </div>
                  </label>

                  <label
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-all",
                      paymentMethod === 'COD'
                        ? "border-gold bg-gold/5"
                        : "border-border hover:border-gold/50"
                    )}
                  >
                    <RadioGroupItem value="COD" id="cod" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-5 h-5" />
                        <span className="font-semibold">Pay on {deliveryOption === 'pickup' ? 'Pickup' : 'Delivery'}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        Pay the rider when you receive your order
                      </p>
                    </div>
                  </label>
                </RadioGroup>
              </div>

              {/* Submit Button - Mobile */}
              <Button
                type="submit"
                disabled={isProcessing}
                className="w-full h-14 bg-gradient-to-r from-gold to-accent text-primary-foreground text-lg font-semibold hover:opacity-90 lg:hidden"
              >
                {isProcessing ? (
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    Processing...
                  </span>
                ) : (
                  `Place Order • ${formatPrice(total)}`
                )}
              </Button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:sticky lg:top-20 lg:self-start">
            <div className="bg-card border border-border rounded-xl p-6">
              <h2 className="font-serif text-xl font-semibold mb-4">
                Order Summary
              </h2>

              {/* Cart Items */}
              <div className="space-y-3 max-h-64 overflow-auto">
                {items.map((item) => (
                  <div key={item.product.id} className="flex gap-3">
                    <div className="w-12 h-12 rounded-md bg-muted/50 flex items-center justify-center shrink-0">
                      <Package className="w-6 h-6 text-muted-foreground/50" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.product.size} × {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gold shrink-0">
                      {formatPrice(item.product.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              {/* Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Savings</span>
                    <span>-{formatPrice(totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery</span>
                  <span className={cn(deliveryFee === 0 && "text-gold")}>
                    {deliveryFee === 0 ? 'FREE (Pickup)' : formatPrice(deliveryFee)}
                  </span>
                </div>
              </div>

              <Separator className="my-4" />

              <div className="flex justify-between items-center">
                <span className="font-semibold text-lg">Total</span>
                <span className="font-bold text-2xl text-gradient-gold">{formatPrice(total)}</span>
              </div>

              {/* Submit Button - Desktop */}
              <Button
                type="submit"
                disabled={isProcessing}
                onClick={handleSubmit}
                className="w-full h-12 mt-6 bg-gradient-to-r from-gold to-accent text-primary-foreground font-semibold hover:opacity-90 hidden lg:flex"
              >
                {isProcessing ? (
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    Processing...
                  </span>
                ) : (
                  'Place Order'
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center mt-4">
                By placing your order, you agree that you are 18+ years old.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
