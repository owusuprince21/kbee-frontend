import Link from 'next/link';
import type { Metadata } from 'next';

import PolicyPage from '@/components/static/PolicyPage';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Shipping & Delivery',
  description: 'How Kbee Computers delivers across Ghana: shipping fees, delivery times, order updates and what to do if something goes wrong.',
  path: '/policies/shipping',
});

const UPDATED = 'December 17, 2026';

export default function ShippingPolicyPage() {
  return (
    <PolicyPage
      title="Shipping & Delivery"
      intro="We deliver nationwide across Ghana. Here is how fees are worked out, how long delivery takes and how you stay updated."
      updated={UPDATED}
      path="/policies/shipping"
      sections={[
        {
          id: 'coverage',
          title: 'Where we deliver',
          body: <p>We deliver to all regions in Ghana. Enter your region and town at checkout and we will confirm that we can reach you before you pay.</p>,
        },
        {
          id: 'fees',
          title: 'Shipping fees',
          body: (
            <ul>
              <li>The shipping fee is calculated at checkout from your region and town.</li>
              <li>You always see the exact fee in your order summary <strong>before</strong> you pay.</li>
              <li>Large or heavy items may cost more to ship; this is included in the fee shown at checkout.</li>
            </ul>
          ),
        },
        {
          id: 'times',
          title: 'Delivery times',
          body: (
            <>
              <ul>
                <li><strong>Accra and Tema:</strong> usually 1–2 business days.</li>
                <li><strong>Other regions:</strong> usually 2–5 business days, depending on courier routes and your exact location.</li>
              </ul>
              <p>Orders are processed after payment is confirmed. Orders placed on weekends or public holidays are processed the next business day.</p>
            </>
          ),
        },
        {
          id: 'updates',
          title: 'Order updates',
          body: (
            <>
              <p>We email you at each step: order confirmed, packed, shipped and delivered. This works for guest checkouts too: updates go to the email address you entered at checkout.</p>
              <p>Signed-in customers can also follow every order from <Link href="/orders">My orders</Link>.</p>
            </>
          ),
        },
        {
          id: 'receiving',
          title: 'Receiving your order',
          body: (
            <ul>
              <li>Please make sure the phone number on your order is reachable; the courier may call before delivery.</li>
              <li>Check the package before you accept it. If the box is visibly damaged, note it with the courier and contact us the same day.</li>
              <li>Keep the original packaging until you are happy with the item. You need it for any return.</li>
            </ul>
          ),
        },
        {
          id: 'problems',
          title: 'Delays, wrong or damaged items',
          body: (
            <p>
              If your order is late, the wrong item arrived or it was damaged in transit, contact us with your order code and we will sort it out. See our{' '}
              <Link href="/policies/returns">Returns &amp; refunds policy</Link> for exchanges and refunds.
            </p>
          ),
        },
      ]}
    />
  );
}
