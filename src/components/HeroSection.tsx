import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Clock, CreditCard, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import heroBg from '@/assets/hero-bg.jpg';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Background image with overlay */}
      <div className="absolute inset-0">
        <img 
          src={heroBg} 
          alt="Premium liquor collection" 
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-background/70" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
      </div>
      
      {/* Content */}
      <div className="relative container py-12 md:py-20">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 text-xs font-medium rounded-full bg-gold/20 text-gold border border-gold/30">
              Ngong Town's Finest
            </span>
          </div>
          
          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4 leading-tight">
            Premium Spirits,{' '}
            <span className="text-gradient-gold">Delivered Fast</span>
          </h1>
          
          <p className="text-lg text-muted-foreground mb-8 max-w-lg">
            Your trusted liquor store in Ngong Town. Browse our curated selection 
            of whiskeys, wines, beers and more. Free delivery within Ngong.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mb-12">
            <Button
              asChild
              size="lg"
              className="h-12 px-8 bg-gradient-to-r from-gold to-accent text-primary-foreground font-semibold hover:opacity-90 group"
            >
              <Link to="/#products">
                Shop Now
                <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 px-8 border-gold/30 hover:bg-gold/10"
            >
              <Link to="/deals">
                View Deals
              </Link>
            </Button>
          </div>

          {/* Feature pills */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 bg-muted/30 backdrop-blur-sm rounded-lg px-3 py-2 border border-border/50">
              <Truck className="w-4 h-4 text-gold shrink-0" />
              <span className="text-xs text-muted-foreground">Free Delivery</span>
            </div>
            <div className="flex items-center gap-2 bg-muted/30 backdrop-blur-sm rounded-lg px-3 py-2 border border-border/50">
              <Clock className="w-4 h-4 text-gold shrink-0" />
              <span className="text-xs text-muted-foreground">Fast Delivery</span>
            </div>
            <div className="flex items-center gap-2 bg-muted/30 backdrop-blur-sm rounded-lg px-3 py-2 border border-border/50">
              <CreditCard className="w-4 h-4 text-gold shrink-0" />
              <span className="text-xs text-muted-foreground">MPESA & COD</span>
            </div>
            <div className="flex items-center gap-2 bg-muted/30 backdrop-blur-sm rounded-lg px-3 py-2 border border-border/50">
              <MapPin className="w-4 h-4 text-gold shrink-0" />
              <span className="text-xs text-muted-foreground">Ngong Town</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
