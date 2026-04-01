import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <Button
      size="icon"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={cn(
        "fixed bottom-24 md:bottom-8 right-20 z-40 w-10 h-10 rounded-full",
        "bg-gradient-to-r from-gold to-accent text-primary-foreground shadow-lg",
        "hover:scale-110 transition-all duration-300 animate-in fade-in zoom-in"
      )}
    >
      <ArrowUp className="w-5 h-5" />
    </Button>
  );
}
