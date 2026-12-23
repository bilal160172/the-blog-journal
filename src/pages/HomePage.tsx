import { ArrowRight, ArrowUpRight, Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { EditorialMedia } from '../components/EditorialMedia';
import { NewsletterSection } from '../components/NewsletterSection';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';
import { formatEditorialDate } from '../types/blog';

export function HomePage() {
  const { articles, categories, authors, isBookmarked, toggleBookmark, isDatabaseInitialized } = useBlog();

  const featuredArticle = articles.find((a) => a.isFeatured) || articles[0];
  const trendingArticles = articles
    .filter((a) => a.isTrending && a.id !== featuredArticle?.id)
    .slice(0, 3);
  const fallbackTrending =
    trendingArticles.length >= 3
      ? trendingArticles
      : [
          ...trendingArticles,
          ...articles.filter(
            (a) => a.id !== featuredArticle?.id && !trendingArticles.some((t) => t.id === a.id),
          ),
        ].slice(0, 3);

  const latestArticles = articles
    .filter((a) => a.id !== featuredArticle?.id)
    .slice(0, 6);

  const featuredCategoryName = featuredArticle
    ? categories.find((c) => c.slug === featuredArticle.categorySlug)?.name || featuredArticle.categorySlug
    : '';

  const featuredSaved = featuredArticle ? isBookmarked(featuredArticle.id) : false;

  return (
    <>
      <SeoHead
        title="The Blog Journal – Luxury Editorial & Modern Essays"
        description="Explore long-form essays on technology, business, AI, digital marketing, lifestyle, education, travel, fashion, and wellness at The Blog Journal."
        canonicalPath="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'The Blog Journal',
          description:
            'A luxury editorial digital publication covering technology, business, artificial intelligence, digital marketing, lifestyle, education, travel, fashion, and wellness.',
        }}
      />

      {/* Hero Featured Article */}
      {featuredArticle && (
        <section className="border-b border-[#E6E2DA] dark:border-[#24211D]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-7">
                <Link
                  to={`/article/${featuredArticle.slug}`}
                  className="block h-full overflow-hidden group"
                >
                  <EditorialMedia
                    src={featuredArticle.featuredImage}
                    alt={featuredArticle.imageAlt}
                    title={featuredArticle.title}
                    categoryLabel={featuredCategoryName}
                    plateTheme={featuredArticle.imagePlateTheme}
                    plateIndex="Lead Essay"
                    eager
                    className="aspect-[16/10] lg:h-full w-full"
                    imgClassName="group-hover:scale-[1.02]"
                  />
                </Link>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between editorial-reveal">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#59554E] dark:text-[#A8A297]">
                    <Link
                      to={`/category/${featuredArticle.categorySlug}`}
                      className="font-semibold text-[#9A7B2C] dark:text-[#C9A84C] hover:underline"
                    >
                      {featuredCategoryName}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <span>Featured Essay</span>
                    {featuredArticle.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Demo Content</span>
                      </>
                    )}
                  </div>

                  <h1 className="font-serif text-4xl sm:text-5xl lg:text-[52px] leading-[1.08] font-normal tracking-tight text-[#0E0E0E] dark:text-[#F5F2EC]">
                    <Link
                      to={`/article/${featuredArticle.slug}`}
                      className="hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h1>

                  <p className="text-base text-[#4A4640] dark:text-[#C2BCB1] leading-relaxed max-w-xl">
                    {featuredArticle.subtitle}
                  </p>
                </div>

                <div className="pt-8 mt-8 border-t border-[#E6E2DA] dark:border-[#24211D] space-y-6">
                  <div className="flex items-center justify-between gap-4 text-xs text-[#59554E] dark:text-[#A8A297]">
                    <div>
                      <p className="font-semibold text-[#0E0E0E] dark:text-[#F5F2EC] text-sm">
                        {featuredArticle.authorName}
                      </p>
                      <p className="mt-0.5 tabular-nums">
                        {formatEditorialDate(featuredArticle.publishedAt)} · {featuredArticle.readingTimeMinutes} min read
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={featuredSaved ? 'Remove featured essay from bookmarks' : 'Bookmark featured essay'}
                      onClick={() => void toggleBookmark(featuredArticle)}
                      className={`p-2.5 border transition-colors cursor-pointer ${
                        featuredSaved
                          ? 'border-[#9A7B2C] text-[#9A7B2C] dark:border-[#C9A84C] dark:text-[#C9A84C]'
                          : 'border-[#E6E2DA] dark:border-[#2A2722] text-[#59554E] dark:text-[#A8A297] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={featuredSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      to={`/article/${featuredArticle.slug}`}
                      className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:bg-[#9A7B2C] dark:hover:bg-[#DEC06B] transition-colors"
                    >
                      Read Featured Essay
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/articles"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#59554E] dark:text-[#C2BCB1] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors"
                    >
                      Browse Archive
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trending Articles */}
      <section className="border-b border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#11100E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E6E2DA] dark:border-[#24211D]">
            <div>
              <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C] mb-1.5">
                Editorial Picks
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-normal">Trending Articles</h2>
            </div>
            <Link
              to="/articles?sort=popular"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#59554E] dark:text-[#C2BCB1] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors whitespace-nowrap"
            >
              View All Curated
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E6E2DA] dark:divide-[#24211D]">
            {fallbackTrending.map((article, idx) => (
              <div key={article.id} className={idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'}>
                <ArticleCard article={article} index={idx} variant="compact" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Blog Posts */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C] mb-1.5">
              {isDatabaseInitialized ? 'Published Editions' : 'Sample Editions (Demo Content)'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">Latest Journal Entries</h2>
          </div>
          <Link
            to="/articles"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#59554E] dark:text-[#C2BCB1] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors whitespace-nowrap"
          >
            Explore All Articles
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {latestArticles.map((article, idx) => (
            <ArticleCard key={article.id} article={article} index={idx + 1} />
          ))}
        </div>
      </section>

      {/* Popular Categories */}
      <section
        id="categories"
        className="border-t border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#11100E]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C] mb-1.5">
              Index &amp; Taxonomy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal mb-3">
              Nine Editorial Disciplines
            </h2>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
              Every subject maintains its own dedicated archive with curated reading lists, structured navigation, and search-friendly category pages.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E6E2DA] dark:border-[#24211D]">
            {categories.map((cat, idx) => {
              const count = articles.filter((a) => a.categorySlug === cat.slug).length;
              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="group p-6 sm:p-7 border-r border-b border-[#E6E2DA] dark:border-[#24211D] hover:bg-[#FAF9F6] dark:hover:bg-[#181613] transition-colors flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-mono text-xs text-[#9A7B2C] dark:text-[#C9A84C] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#7A7469] group-hover:text-[#9A7B2C] dark:group-hover:text-[#C9A84C] transition-colors" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-serif text-2xl font-normal group-hover:text-[#9A7B2C] dark:group-hover:text-[#C9A84C] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                  <p className="text-xs text-[#736D63] dark:text-[#9C968B] tabular-nums">
                    {count} {count === 1 ? 'essay' : 'essays'} published
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Authors */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C] mb-1.5">
              Masthead &amp; Contributors
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">Featured Authors</h2>
          </div>
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#59554E] dark:text-[#C2BCB1] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors whitespace-nowrap"
          >
            Meet the Editorial Desk
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {authors.map((author) => {
            const count = articles.filter((a) => a.authorId === author.id).length;
            return (
              <div
                key={author.id}
                className="flex flex-col justify-between pt-6 border-t border-[#E6E2DA] dark:border-[#24211D] space-y-5"
              >
                <div className="space-y-4">
                  <div className="w-14 h-14 flex items-center justify-center bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#1E1B16] dark:text-[#C9A84C] border border-[#0E0E0E] dark:border-[#C9A84C]/40 font-serif text-lg tracking-wider">
                    {author.initials}
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-normal">{author.name}</h3>
                    <p className="text-xs text-[#9A7B2C] dark:text-[#C9A84C] mt-1">
                      {author.role} · {author.location}
                    </p>
                  </div>
                  <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                    {author.bio}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E6E2DA]/70 dark:border-[#24211D] flex items-center justify-between text-xs">
                  <span className="text-[#736D63] dark:text-[#9C968B] tabular-nums">
                    {count} {count === 1 ? 'article' : 'articles'}
                  </span>
                  <Link
                    to={`/articles?author=${encodeURIComponent(author.id)}`}
                    className="font-medium text-[#0E0E0E] dark:text-[#F5F2EC] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors"
                  >
                    Read Essays
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Newsletter Section */}
      <NewsletterSection source="homepage" />
    </>
  );
}
