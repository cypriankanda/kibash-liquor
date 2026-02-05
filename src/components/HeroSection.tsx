import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Clock, CreditCard, MapPin, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function HeroSection() {
  return (
    <section className="relative min-h-[85vh] flex items-center overflow-hidden">
      {/* Enhanced background image with parallax effect */}
      <div className="absolute inset-0 z-0">
        <img 
          src="/hero.jpg" 
          alt="Premium liquor collection" 
          className="w-full h-full object-cover scale-105 animate-[subtle-zoom_20s_ease-in-out_infinite]"
        />
        {/* Multi-layer gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
        {/* Subtle vignette effect */}
        <div className="absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.5)]" />
      </div>
      
      {/* Content */}
      <div className="relative z-10 container py-16 md:py-24">
        <div className="max-w-3xl space-y-8">
          {/* Badge with animation */}
          <div className="flex items-center gap-2 animate-in fade-in duration-700">
            <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-300 border border-amber-500/40 backdrop-blur-sm shadow-lg shadow-amber-500/10">
              Ngong Town's Finest
            </span>
          </div>
          
          {/* Main headline with improved typography */}
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
            <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.1] tracking-tight">
              Premium Spirits,{' '}
              <span className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 bg-clip-text text-transparent bg-[length:200%_auto] animate-[gradient_3s_ease_infinite]">
                Delivered Fast
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-200 max-w-2xl leading-relaxed font-light">
              Your trusted liquor store in Ngong Town. Browse our curated selection 
              of whiskeys, wines, beers and more.{' '}
              <span className="text-amber-400 font-medium">Free delivery within Ngong.</span>
            </p>
          </div>

          {/* CTA buttons with improved hierarchy */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            <Button
              asChild
              size="lg"
              className="h-14 px-10 text-base font-bold bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-black shadow-2xl shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-105 transition-all duration-300 group border-0"
            >
              <Link to="/#products">
                Shop Now
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-14 px-10 text-base font-semibold border-2 border-amber-500/50 text-white hover:bg-amber-500/10 hover:border-amber-400 backdrop-blur-sm transition-all duration-300 hover:scale-105"
            >
              <Link to="/deals">
                View Special Deals
              </Link>
            </Button>
          </div>

          {/* Enhanced feature pills with better visual hierarchy */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500">
            {[
              { icon: Truck, text: 'Free Delivery', subtext: 'Within Ngong' },
              { icon: Clock, text: 'Fast Delivery', subtext: '30-60 mins' },
              { icon: CreditCard, text: 'Easy Payment', subtext: 'MPESA & COD' },
              { icon: MapPin, text: 'Local Store', subtext: 'Ngong Town' },
            ].map((feature, index) => (
              <div
                key={index}
                className="group flex items-center gap-3 bg-white/5 backdrop-blur-md rounded-xl px-4 py-4 border border-white/10 hover:border-amber-500/50 hover:bg-white/10 transition-all duration-300 cursor-default"
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <feature.icon className="w-5 h-5 text-amber-400" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-white truncate">
                    {feature.text}
                  </span>
                  <span className="text-xs text-gray-400 truncate">
                    {feature.subtext}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 hidden md:block animate-bounce">
        <div className="w-6 h-10 rounded-full border-2 border-amber-500/50 flex items-start justify-center p-2">
          <div className="w-1.5 h-3 bg-amber-400 rounded-full animate-[scroll_2s_ease-in-out_infinite]" />
        </div>
      </div>
    </section>
  );
}