import Link from 'next/link';
import type { Metadata } from 'next';

import PolicyPage from '@/components/static/PolicyPage';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Terms & Conditions',
  description: 'The terms that apply when you browse and buy from Kbee Computers: orders, pricing, payment, delivery, returns and warranty.',
  path: '/policies/terms',
});

const UPDATED = 'December 17, 2026';

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      intro="These terms apply when you use kbeecomputersgh.com and buy from Kbee Computers. Please read them before placing an order."
      updated={UPDATED}
      path="/policies/terms"
      sections={[
        {
          id: 'about',
          title: 'About these terms',
          body: <p>By using this website or placing an order you agree to these terms. We may update them from time to time; the version on this page when you order is the one that applies to that order.</p>,
        },
        {
          id: 'products',
          title: 'Products and condition',
          body: (
            <ul>
              <li>Each product page states whether an item is <strong>Brand new</strong> or <strong>UK used</strong>. Used items are tested and graded before sale.</li>
              <li>Photos are for illustration. Specifications listed on the product page describe the item you receive.</li>
              <li>Stock is limited. An item is only reserved for you once your payment is confirmed.</li>
            </ul>
          ),
        },
        {
          id: 'pricing',
          title: 'Prices',
          body: <p>Prices are in Ghana cedis (GH₵). The shipping fee and any payment charge are shown separately at checkout before you pay. If a price on the site is clearly wrong, we will contact you before processing the order and you can cancel for a full refund.</p>,
        },
        {
          id: 'orders',
          title: 'Placing an order',
          body: (
            <ul>
              <li>You can order with an account or as a guest. Guests must give a valid email address: we send the receipt and order updates there.</li>
              <li>Your order is confirmed when payment succeeds and you receive a confirmation email with your order code.</li>
              <li>We may cancel an order if an item turns out to be unavailable or we suspect fraud. If that happens you get a full refund.</li>
            </ul>
          ),
        },
        {
          id: 'payment',
          title: 'Payment',
          body: <p>Payments are processed securely by Paystack (card and mobile money). Kbee Computers never sees or stores your full card details.</p>,
        },
        {
          id: 'delivery',
          title: 'Delivery',
          body: (
            <p>
              Delivery fees and times are explained in our <Link href="/policies/shipping">Shipping &amp; delivery policy</Link>. Ownership and risk pass to you when the item is delivered.
            </p>
          ),
        },
        {
          id: 'returns',
          title: 'Returns, refunds and warranty',
          body: (
            <p>
              Returns, exchanges, refunds and warranty claims are handled under our <Link href="/policies/returns">Returns &amp; refunds policy</Link>. This does not affect your rights under Ghanaian consumer law.
            </p>
          ),
        },
        {
          id: 'accounts',
          title: 'Your account',
          body: <p>Keep your sign-in details private. You are responsible for activity on your account. Tell us straight away if you think someone else has used it.</p>,
        },
        {
          id: 'privacy',
          title: 'Privacy',
          body: (
            <p>
              We use your details only to process orders, deliver them and support you. See our <Link href="/policies/privacy">Privacy policy</Link> and <Link href="/policies/cookies">Cookie policy</Link>.
            </p>
          ),
        },
        {
          id: 'law',
          title: 'Governing law',
          body: <p>These terms are governed by the laws of the Republic of Ghana. If a problem comes up, please contact us first. Most issues are resolved quickly.</p>,
        },
      ]}
    />
  );
}
