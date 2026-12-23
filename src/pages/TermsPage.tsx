import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';

export function TermsPage() {
  return (
    <>
      <SeoHead
        title="Terms of Service | The Blog Journal"
        description="Review the publishing terms, demo content disclaimer, intellectual property notice, and usage guidelines for The Blog Journal."
        canonicalPath="/terms"
      />

      <article className="max-w-3xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-8">
        <header className="space-y-3 pb-8 border-b border-[#E6E2DA] dark:border-[#24211D]">
          <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">Legal Documentation</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal">Terms of Service</h1>
          <p className="text-xs text-[#59554E] dark:text-[#A8A297]">
            Effective date: December 22, 2026
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">1. Editorial Content &amp; Demo Disclaimer</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            Articles labeled as “Demo Edition” or “Demo Content” are sample editorial pieces provided to demonstrate formatting, taxonomy, search, and publishing tools. They are informational demonstrations rather than personalized financial, medical, or legal advice.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">2. Intellectual Property</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            Unless otherwise noted, original articles, editorial layouts, and imagery published on The Blog Journal remain the property of the publication and its respective authors. Brief excerpts may be shared with clear attribution and a direct link back to the original article URL.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">3. Acceptable Use</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            Visitors agree not to submit unlawful or abusive messages via the contact form, attempt unauthorized access to administrative routes, or circumvent database security rules.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-normal">4. Questions</h2>
          <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
            For questions regarding these terms or permissions, please write to us via the{' '}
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
