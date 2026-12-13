import { MessageCircle } from 'lucide-react';

export function WhatsAppButton() {
  const phoneNumber = '254759377437';
  const message = encodeURIComponent("Hi Kibanda Liquor Store! I'd like to place an order / ask about your products.");
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-20 md:bottom-6 right-4 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-[hsl(142_70%_45%)] text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 group"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline text-sm font-semibold group-hover:inline">Chat with us</span>
    </a>
  );
}
