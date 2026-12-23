import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';

export function PrivacyPage() {
  return (
    <>
      <SeoHead
        title="Privacy Policy | The Blog Journal"
        description="Read how The Blog Journal handles cookies, browser storage, newsletter subscriptions, contact inquiries, and administrator authentication."
        canonicalPath="/privacy"
      />

      <article className="max-w-3xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-8">
        <header className="space-y-3 pb-8 border-b border-[#E6E2DA] dark:border-[#24211D]">
          <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">Legal Documentation</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">Privacy Policy</h1>
          <p className="text-xs text-[#59554E] dark:text-[#A8A297]">
            Effective date: December 22, 2026
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">1. Information We Collect</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            When you voluntarily subscribe to our newsletter or submit the contact form, we store only the fields you provide—such as your email address, name, subject, and message—alongside a server timestamp in our protected Firestore database.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">2. Browser Storage &amp; Preferences</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            We store essential local preferences in your browser to remember your light or dark reading theme, cookie notice choice, and saved article bookmarks. If you sign in with Google, your bookmarks are synced privately to your account only.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">3. Access Control &amp; Security</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            Newsletter subscriber lists and contact form submissions are strictly isolated by database security rules. Public visitors cannot read, enumerate, modify, or delete submitted records. Only verified administrators can review inquiries or export subscriber lists.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">4. Data Retention &amp; Requests</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            You may request removal of your email address or correspondence at any time by reaching out through our{' '}
            <Link to="/contact" className="underline text-[#9A7B2C] dark:text-[#C9A84C]">
              Contact page
            </Link>
            .
          </p>
        </section>
      </article>
    </>
  );
}
