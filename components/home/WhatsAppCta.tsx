import { MessageCircle } from 'lucide-react';

const NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '233248147215').replace(/[^\d]/g, '');

export default function WhatsAppCta() {
  const href = `https://wa.me/${NUMBER}?text=${encodeURIComponent('Hello Kbee Computers, please send me your latest deals and new arrivals.')}`;
  return (
    <section className="container py-14 md:py-16">
      <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border border-border bg-card p-8 text-center shadow-sm md:flex-row md:p-10 md:text-left">
        <div>
          <h2 className="text-2xl font-bold md:text-3xl">Never miss a deal</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Message us on WhatsApp for our latest offers, new arrivals and help choosing the right laptop for your budget.</p>
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-green-600 px-7 py-3.5 font-semibold text-white shadow-lg transition hover:scale-[1.03] hover:bg-green-700 active:scale-95">
          <MessageCircle className="h-5 w-5" />
          Chat on WhatsApp
        </a>
      </div>
    </section>
  );
}
