import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Wine, AlertTriangle } from 'lucide-react';

const AGE_VERIFIED_KEY = 'kibash-age-verified';

export function AgeVerificationModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const verified = localStorage.getItem(AGE_VERIFIED_KEY);
    if (!verified) {
      setIsOpen(true);
    } else {
      setIsVerified(true);
    }
  }, []);

  const handleVerify = () => {
    localStorage.setItem(AGE_VERIFIED_KEY, 'true');
    setIsVerified(true);
    setIsOpen(false);
  };

  const handleDeny = () => {
    window.location.href = 'https://www.google.com';
  };

  if (isVerified) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md border-gold/30 bg-gradient-to-b from-card to-background"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold to-accent flex items-center justify-center mb-6">
            <Wine className="w-10 h-10 text-primary-foreground" />
          </div>
          
          <h2 className="font-serif text-2xl font-bold text-foreground mb-2">
            Age Verification Required
          </h2>
          
          <p className="text-muted-foreground mb-6 max-w-sm">
            You must be 18 years or older to access this website. By entering, you confirm that you are of legal drinking age in Kenya.
          </p>

          <div className="flex items-center gap-2 mb-6 text-sm text-amber-400/80 bg-amber-500/10 px-4 py-2 rounded-lg">
            <AlertTriangle className="w-4 h-4" />
            <span>Drink Responsibly</span>
          </div>

          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1 border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50"
              onClick={handleDeny}
            >
              I'm Under 18
            </Button>
            <Button
              className="flex-1 bg-gradient-to-r from-gold to-accent text-primary-foreground hover:opacity-90"
              onClick={handleVerify}
            >
              I'm 18 or Older
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-4">
            © {new Date().getFullYear()} Kibanda Liquor Store. Ngong Town, Kenya.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
