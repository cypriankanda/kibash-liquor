import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, Package, Phone, Hash, CheckCircle, Clock, XCircle, Truck, MapPin, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface OrderResult {
  id: string;
  order_reference: string;
  customer_name: string;
  phone_number: string;
  address_text: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name: string;
    product_size: string | null;
    quantity: number;
    unit_price: number;
    total_price: number;
  }>;
}

export default function TrackOrder() {
  const [searchValue, setSearchValue] = useState('');
  const [searchType, setSearchType] = useState<'reference' | 'phone'>('reference');
  const [orders, setOrders] = useState<OrderResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;
  const formatDate = (date: string) => new Date(date).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchValue.trim()) return;

    setIsSearching(true);
    setHasSearched(true);

    try {
      let query = supabase
        .from('orders')
        .select(`
          id, order_reference, customer_name, phone_number, address_text,
          total_amount, payment_method, payment_status, order_status, created_at,
          order_items (id, product_name, product_size, quantity, unit_price, total_price)
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (searchType === 'reference') {
        query = query.ilike('order_reference', `%${searchValue.trim()}%`);
      } else {
        query = query.ilike('phone_number', `%${searchValue.trim()}%`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Search error:', error);
        setOrders([]);
      } else {
        setOrders((data || []) as OrderResult[]);
      }
    } catch (error) {
      console.error('Track order error:', error);
      setOrders([]);
    }

    setIsSearching(false);
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return <Badge className="bg-success/20 text-success"><CheckCircle className="w-3 h-3 mr-1" /> Paid</Badge>;
      case 'PENDING':
      case 'QUEUED':
        return <Badge className="bg-gold/20 text-gold"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>;
      case 'FAILED':
        return <Badge className="bg-destructive/20 text-destructive"><XCircle className="w-3 h-3 mr-1" /> Failed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" /> New</Badge>;
      case 'PROCESSING':
        return <Badge className="bg-primary/20 text-primary"><Truck className="w-3 h-3 mr-1" /> Processing</Badge>;
      case 'DELIVERED':
        return <Badge className="bg-success/20 text-success"><CheckCircle className="w-3 h-3 mr-1" /> Delivered</Badge>;
      case 'CANCELLED':
        return <Badge className="bg-destructive/20 text-destructive"><XCircle className="w-3 h-3 mr-1" /> Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getStatusTimeline = (order: OrderResult) => {
    const steps = [
      { label: 'Order Placed', done: true },
      { label: 'Payment', done: order.payment_status === 'PAID' },
      { label: 'Processing', done: order.order_status === 'PROCESSING' || order.order_status === 'DELIVERED' },
      { label: 'Delivered', done: order.order_status === 'DELIVERED' },
    ];
    return steps;
  };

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
            <h1 className="font-serif text-lg font-semibold">Track Your Order</h1>
          </div>
          <div className="w-20" />
        </div>
      </header>

      <main className="container py-8 max-w-2xl mx-auto">
        {/* Search Form */}
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="font-serif text-xl font-semibold mb-4 flex items-center gap-2">
            <Search className="w-5 h-5 text-gold" />
            Find Your Order
          </h2>

          {/* Search Type Toggle */}
          <div className="flex gap-2 mb-4">
            <Button
              variant={searchType === 'reference' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSearchType('reference')}
              className={cn(
                searchType === 'reference' && "bg-gradient-to-r from-gold to-accent text-primary-foreground"
              )}
            >
              <Hash className="w-4 h-4 mr-1" />
              Order Number
            </Button>
            <Button
              variant={searchType === 'phone' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSearchType('phone')}
              className={cn(
                searchType === 'phone' && "bg-gradient-to-r from-gold to-accent text-primary-foreground"
              )}
            >
              <Phone className="w-4 h-4 mr-1" />
              Phone Number
            </Button>
          </div>

          <form onSubmit={handleSearch} className="flex gap-3">
            <Input
              placeholder={searchType === 'reference' ? 'Enter order number (e.g., KIBASH-...)' : 'Enter phone number'}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="flex-1"
            />
            <Button 
              type="submit" 
              disabled={isSearching}
              className="bg-gradient-to-r from-gold to-accent text-primary-foreground"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </form>
        </div>

        {/* Results */}
        {isSearching && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-gold animate-spin" />
          </div>
        )}

        {!isSearching && hasSearched && orders.length === 0 && (
          <div className="text-center py-12">
            <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Package className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-2 text-foreground">No orders found</h3>
            <p className="text-muted-foreground text-sm">
              Check your {searchType === 'reference' ? 'order number' : 'phone number'} and try again
            </p>
          </div>
        )}

        {!isSearching && orders.length > 0 && (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-card border border-border rounded-xl overflow-hidden">
                {/* Order Header */}
                <div className="p-4 bg-muted/20 border-b border-border">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-bold text-gold text-lg">{order.order_reference}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(order.created_at)}</p>
                    </div>
                    <div className="flex gap-2">
                      {getPaymentStatusBadge(order.payment_status)}
                      {getOrderStatusBadge(order.order_status)}
                    </div>
                  </div>
                </div>

                {/* Progress Timeline */}
                <div className="px-4 py-5">
                  <div className="flex items-center justify-between">
                    {getStatusTimeline(order).map((step, idx) => (
                      <div key={idx} className="flex flex-col items-center flex-1">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center mb-1 text-xs font-bold",
                          step.done
                            ? "bg-gradient-to-r from-gold to-accent text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}>
                          {step.done ? '✓' : idx + 1}
                        </div>
                        <span className={cn(
                          "text-[10px] text-center leading-tight",
                          step.done ? "text-foreground font-medium" : "text-muted-foreground"
                        )}>
                          {step.label}
                        </span>
                        {idx < 3 && (
                          <div className={cn(
                            "hidden sm:block absolute h-0.5 w-full top-4",
                            step.done ? "bg-gold" : "bg-muted"
                          )} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Order Items */}
                <div className="p-4 space-y-2">
                  {order.order_items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-foreground">
                        {item.product_name} {item.product_size && `(${item.product_size})`} × {item.quantity}
                      </span>
                      <span className="font-medium text-foreground">{formatPrice(item.total_price)}</span>
                    </div>
                  ))}
                  <Separator className="my-2" />
                  <div className="flex justify-between font-bold">
                    <span className="text-foreground">Total</span>
                    <span className="text-gold">{formatPrice(order.total_amount)}</span>
                  </div>
                </div>

                {/* Delivery Info */}
                <div className="p-4 bg-muted/10 border-t border-border">
                  <p className="text-sm flex items-center gap-2 text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {order.address_text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
