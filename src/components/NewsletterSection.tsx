import { ArrowRight, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useBlog } from '../context/BlogContext';

interface NewsletterSectionProps {
  source?: 'homepage' | 'article' | 'footer';
  compact?: boolean;
}

export function NewsletterSection({ source = 'homepage', compact = false }: NewsletterSectionProps) {
  const { subscribeNewsletter } = useBlog();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await subscribeNewsletter(email, source);
      setSubmitted(true);
      setEmail('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save your subscription right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Newsletter subscription"
      className={
        compact
          ? 'border border-[#E6E2DA] dark:border-[#2A2722] bg-white dark:bg-[#141414] p-6 sm:p-8'
          : 'border-t border-[#E6E2DA] dark:border-[#24211D] bg-[#F2EFE8] dark:bg-[#131210]'
      }
    >
      <div className={compact ? '' : 'max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20'}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-medium tracking-wide text-[#9A7B2C] dark:text-[#C9A84C]">
              The Weekly Dispatch
            </p>
            <h2 className={`font-serif ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'} leading-tight`}>
              Quietly curated essays, delivered once each week.
            </h2>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed max-w-xl">
              Receive our latest reporting across technology, business, culture, and thoughtful living. No spam, no third-party syndication, unsubscribe anytime.
            </p>
          </div>

          <div className="lg:col-span-5">
            {submitted ? (
              <div className="border border-[#9A7B2C]/40 dark:border-[#C9A84C]/40 bg-white dark:bg-[#191815] p-5 flex items-start gap-3">
                <Check className="w-5 h-5 text-[#9A7B2C] dark:text-[#C9A84C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Subscription recorded</p>
                  <p className="text-xs text-[#59554E] dark:text-[#A8A297] mt-1">
                    Thank you for joining The Blog Journal reader list.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    aria-label="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="flex-1 px-4 py-3 text-sm bg-white dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2F2B25] text-[#0E0E0E] dark:text-[#F5F2EC] placeholder:text-[#7A7469] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:bg-[#9A7B2C] dark:hover:bg-[#DEC06B] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{submitting ? 'Saving...' : 'Subscribe'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                {error && (
                  <p role="alert" className="text-xs text-[#9E2A2B] dark:text-[#E88D8D]">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
