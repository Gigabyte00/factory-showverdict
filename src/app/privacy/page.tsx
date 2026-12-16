import { getSiteConfig } from '@/lib/site-config';
import { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const site = getSiteConfig();
  return {
    title: `Privacy Policy`,
    description: `Privacy policy for ${site.name}. How we collect, use, and protect your information.`,
    alternates: { canonical: '/privacy' },
  };
}

export default function PrivacyPage() {
  const site = getSiteConfig();
  const domain = site.domain?.replace('https://', '') ?? 'example.com';

  return (
    <div className="min-h-screen py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto prose prose-lg">
          <h1>Privacy Policy</h1>
          <p className="text-muted-foreground">Last updated: December 16, 2026</p>

          <h2>Information We Collect</h2>
          <p>
            {site.name} collects minimal information to provide a better experience:
          </p>
          <ul>
            <li><strong>Your privacy choices.</strong> Analytics starts off. Use Privacy settings near the top of any page to allow analytics, decline or change your mind. We remember your choice on this site for up to 180 days. If cookies are blocked or your browser sends Global Privacy Control or Do Not Track, optional measurement stays off.</li>
            <li><strong>Analytics.</strong> With permission, we use Google Analytics to see which pages readers visit and where they arrive from. We may also measure page performance. Loading comments connects to Giscus and GitHub, which receive browser and network information.</li>
            <li><strong>Email addresses:</strong> If you subscribe to our newsletter, we collect your email address. We never sell or share your email with third parties.</li>
            <li><strong>Shopping analytics.</strong> With analytics on, we may record the offer, referring page, time, campaign, browser details and a hashed network address. We may add a click identifier to a partner link and remember the last offer in a first-party cookie for up to 180 days.</li>
          </ul>

          <h2>How We Use Your Information</h2>
          <ul>
            <li>To send newsletter updates (only if you subscribe)</li>
            <li>To improve our content and site experience</li>
            <li>To analyze site traffic and trends</li>
          </ul>

          <h2>Affiliate Links &amp; Advertising</h2>
          <p>
            {site.name} participates in affiliate programs. When you click an affiliate link and make a purchase,
            we may earn a commission at no additional cost to you. Product links work either way. They can still include our affiliate tag and earn us a commission at no extra cost to you. Retailers and affiliate networks may use their own cookies once you follow a link.
            This does not affect our editorial independence or product ratings.
          </p>

          <h2>Third-Party Services</h2>
          <p>We use the following third-party services:</p>
          <ul>
            <li><strong>Google Analytics:</strong> For site analytics (see <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's Privacy Policy</a>)</li>
            <li><strong>Vercel:</strong> For hosting (see <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel's Privacy Policy</a>)</li>
          </ul>

          <h2>Your Rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Unsubscribe from our newsletter at any time</li>
            <li>Request deletion of any personal data we hold</li>
            <li>Change your analytics choice at any time in Privacy settings</li>
          </ul>

          <h2>Contact</h2>
          <p>
            For privacy-related questions, contact us at <strong>privacy@{domain}</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
