import { Link } from 'react-router-dom';
import { NewsletterSection } from '../components/NewsletterSection';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';

export function AboutPage() {
  const { authors, categories, articles } = useBlog();

  return (
    <>
      <SeoHead
        title="About Us | The Blog Journal"
        description="Learn about the editorial mission, publishing standards, and contributing writers behind The Blog Journal."
        canonicalPath="/about"
      />

      <section className="max-w-5xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-14">
        <header className="space-y-4 max-w-3xl">
          <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">About the Publication</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-tight">
            Thoughtful journalism designed for unhurried reading.
          </h1>
          <p className="text-lg text-[#4A4640] dark:text-[#C2BCB1] leading-relaxed">
            The Blog Journal is a modern digital publication organized around clarity, restraint, and enduring subjects—spanning technology, business, artificial intelligence, digital marketing, lifestyle, education, travel, fashion, and wellness.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#E6E2DA] dark:border-[#24211D]">
          {[
            {
              num: '01',
              title: 'Editorial Restraint',
              body: 'Every layout favors legibility over visual distraction: balanced serif headlines, comfortable prose measure, and dedicated light and dark reading editions.',
            },
            {
              num: '02',
              title: 'Structured Discovery',
              body: 'Clean URLs, explicit category taxonomies, descriptive metadata, and Schema.org Article markup ensure essays remain easy to locate and archive.',
            },
            {
              num: '03',
              title: 'Transparent Content',
              body: 'Sample articles provided with the initial journal edition are labeled clearly as demo content. No fabricated testimonials or synthetic analytics are displayed.',
            },
          ].map((pillar) => (
            <div
              key={pillar.num}
              className="p-7 border-r border-b border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] space-y-3"
            >
              <span className="font-mono text-xs text-[#9A7B2C] dark:text-[#C9A84C]">{pillar.num}</span>
              <h2 className="font-serif text-2xl font-normal">{pillar.title}</h2>
              <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>

        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2DA] dark:border-[#24211D] pb-4">
            <h2 className="font-serif text-3xl font-normal">Editorial Masthead</h2>
            <p className="text-xs text-[#59554E] dark:text-[#A8A297] tabular-nums">
              {categories.length} Categories · {articles.length} Published Essays
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {authors.map((author) => (
              <div
                key={author.id}
                className="flex gap-5 items-start pb-8 border-b border-[#E6E2DA] dark:border-[#24211D]"
              >
                <div className="w-14 h-14 flex items-center justify-center bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#1E1B16] dark:text-[#C9A84C] border border-[#0E0E0E] dark:border-[#C9A84C]/40 font-serif text-lg shrink-0">
                  {author.initials}
                </div>
                <div className="space-y-2">
                  <h3 className="font-serif text-xl">{author.name}</h3>
                  <p className="text-xs text-[#9A7B2C] dark:text-[#C9A84C]">
                    {author.role} · {author.location}
                  </p>
                  <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                    {author.bio}
                  </p>
                  <p className="text-xs text-[#736D63] dark:text-[#9C968B]">
                    Desks: {author.focusAreas.join(', ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl font-normal">Pitch an essay or contact the desk</h2>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297]">
              We welcome thoughtful inquiries, corrections, and editorial partnership notes.
            </p>
          </div>
          <Link
            to="/contact"
            className="px-6 py-3 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 text-center"
          >
            Contact the Desk
          </Link>
        </div>
      </section>

      <NewsletterSection source="homepage" />
    </>
  );
}
