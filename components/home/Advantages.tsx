import { CreditCard, Headphones, ShieldCheck, Truck } from 'lucide-react';

const ITEMS = [
  { Icon: Truck, title: 'Nationwide Delivery', text: 'Fast and reliable delivery to every region of Ghana.' },
  { Icon: ShieldCheck, title: '100% Secure Payment', text: 'Your transactions are protected from checkout to confirmation.' },
  { Icon: CreditCard, title: 'Mobile Money & Cards', text: 'Pay your way with MTN MoMo, Telecel, AirtelTigo, Visa or Mastercard.' },
  { Icon: Headphones, title: '24/7 Dedicated Support', text: 'We are here to help whenever you need us. Call or chat on WhatsApp.' },
];

export default function Advantages() {
  return (
    <section className="bg-section-alt py-14 md:py-16">
      <div className="container">
        <h2 className="section-title mb-8 md:mb-10">Why Shop With Us</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {ITEMS.map(({ Icon, title, text }) => (
            <div key={title} className="group rounded-xl border border-border bg-card p-6 text-center transition duration-300 hover:-translate-y-1 hover:shadow-lg">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-info/10 text-info transition group-hover:scale-110">
                <Icon className="h-7 w-7" />
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
