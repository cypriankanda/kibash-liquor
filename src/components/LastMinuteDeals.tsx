import { useState, useEffect } from 'react';
import { Clock, Flame } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { getLastMinuteDeals } from '@/data/products';
import type { Product } from '@/data/products';

export function LastMinuteDeals({ deals }: { deals?: Product[] }) {
  const activeDeals = deals ?? getLastMinuteDeals();
  const [timeLeft, setTimeLeft] = useState({ hours: 23, minutes: 59, seconds: 59 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 23, minutes: 59, seconds: 59 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (activeDeals.length === 0) return null;

  const formatTime = (n: number) => n.toString().padStart(2, '0');

  return (
    <section className="py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center">
            <Flame className="w-5 h-5 text-destructive pulse-deal" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Last Minute Deals
            </h2>
            <p className="text-sm text-muted-foreground">
              Limited time offers - Don't miss out!
            </p>
          </div>
        </div>

        {/* Countdown Timer */}
        <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-2">
          <Clock className="w-4 h-4 text-destructive" />
          <span className="text-sm text-muted-foreground">Ends in:</span>
          <div className="flex items-center gap-1 font-mono font-bold text-destructive">
            <span className="bg-background px-2 py-0.5 rounded animate-count-down">
              {formatTime(timeLeft.hours)}
            </span>
            <span>:</span>
            <span className="bg-background px-2 py-0.5 rounded">
              {formatTime(timeLeft.minutes)}
            </span>
            <span>:</span>
            <span className="bg-background px-2 py-0.5 rounded">
              {formatTime(timeLeft.seconds)}
            </span>
          </div>
        </div>
      </div>

      {/* Deals Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {activeDeals.slice(0, 8).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
