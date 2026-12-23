import { Check, Mail, MapPin, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';

export function ContactPage() {
  const { submitContactMessage } = useBlog();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send your message right now. Please check your entries and retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact | The Blog Journal"
        description="Contact The Blog Journal editorial desk for inquiries, story pitches, feedback, or corrections."
        canonicalPath="/contact"
      />

      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">Correspondence</p>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-tight">
                Contact the Editorial Desk
              </h1>
              <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                Send reader feedback, article corrections, sponsorship questions, or essay pitches directly to our secure administrative inbox.
              </p>
            </div>

            <div className="space-y-5 pt-6 border-t border-[#E6E2DA] dark:border-[#24211D] text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#9A7B2C] dark:text-[#C9A84C] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold">Editorial Correspondence</p>
                  <p className="text-[#59554E] dark:text-[#A8A297] text-xs mt-0.5">
                    Messages submitted here are delivered directly to the authenticated Admin Dashboard.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#9A7B2C] dark:text-[#C9A84C] mt-1 shrink-0" />
                <div>
                  <p className="font-semibold">Publication Model</p>
                  <p className="text-[#59554E] dark:text-[#A8A297] text-xs mt-0.5">
                    Independent digital publication · Distributed editorial team.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] p-7 sm:p-10">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-12 h-12 mx-auto flex items-center justify-center border border-[#9A7B2C] dark:border-[#C9A84C] text-[#9A7B2C] dark:text-[#C9A84C]">
                  <Check className="w-5 h-5" />
                </div>
                <h2 className="font-serif text-3xl font-normal">Message received</h2>
                <p className="text-sm text-[#59554E] dark:text-[#A8A297] max-w-md mx-auto leading-relaxed">
                  Your note has been securely recorded in our editorial queue. Thank you for writing to The Blog Journal.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-5 py-2.5 text-xs font-semibold border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="text-xs font-medium block">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="text-xs font-medium block">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-subject" className="text-xs font-medium block">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Editorial inquiry, pitch, or correction"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="text-xs font-medium block">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={6}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share the details of your inquiry..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-[#9E2A2B] dark:text-[#E88D8D]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:bg-[#9A7B2C] dark:hover:bg-[#DEC06B] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
