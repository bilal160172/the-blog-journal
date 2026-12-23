import { ArrowLeft, ArrowRight, Bookmark, Check, Link2, Mail, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { EditorialMedia } from '../components/EditorialMedia';
import { NewsletterSection } from '../components/NewsletterSection';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';
import { formatEditorialDate } from '../types/blog';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { articles, categories, authors, isBookmarked, toggleBookmark } = useBlog();

  const [readingProgress, setReadingProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const articleIndex = articles.findIndex((a) => a.slug === slug);
  const article = articleIndex >= 0 ? articles[articleIndex] : undefined;

  const previousArticle =
    articleIndex >= 0 && articleIndex < articles.length - 1 ? articles[articleIndex + 1] : null;
  const nextArticle = articleIndex > 0 ? articles[articleIndex - 1] : null;

  const category = article ? categories.find((c) => c.slug === article.categorySlug) : undefined;
  const authorProfile = article ? authors.find((au) => au.id === article.authorId) : undefined;

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    const sameCategory = articles.filter(
      (a) => a.id !== article.id && a.categorySlug === article.categorySlug,
    );
    const sharedTag = articles.filter(
      (a) =>
        a.id !== article.id &&
        a.categorySlug !== article.categorySlug &&
        a.tags.some((t) => article.tags.includes(t)),
    );
    const rest = articles.filter(
      (a) =>
        a.id !== article.id &&
        !sameCategory.some((s) => s.id === a.id) &&
        !sharedTag.some((s) => s.id === a.id),
    );
    return [...sameCategory, ...sharedTag, ...rest].slice(0, 3);
  }, [article, articles]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setReadingProgress(0);
    setActiveSectionId(article?.sections[0]?.id || '');
  }, [slug, article?.id]);

  // Reading progress bar (compositor scaleX) + active TOC section tracking
  useEffect(() => {
    if (!article) return;

    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setReadingProgress(pct);

      const offset = scrollTop + 140;
      let current = article.sections[0]?.id || '';
      for (const sec of article.sections) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= offset) {
          current = sec.id;
        }
      }
      setActiveSectionId(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [article]);

  if (!article) {
    return (
      <section className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center space-y-5">
        <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">The Blog Journal</p>
        <h1 className="font-serif text-4xl">Article not found</h1>
        <p className="text-sm text-[#59554E] dark:text-[#A8A297]">
          This essay may have been moved, drafted, or removed from the public archive.
        </p>
        <Link
          to="/articles"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B]"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Archive
        </Link>
      </section>
    );
  }

  const saved = isBookmarked(article.id);
  const shareUrl = `${window.location.origin}/article/${article.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(article.title);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored cleanly inside restricted frames
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, text: article.subtitle, url: shareUrl });
        return;
      } catch {
        // Ignore user cancel
      }
    }
    await handleCopyLink();
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.metaDescription || article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    author: {
      '@type': 'Person',
      name: article.authorName,
      jobTitle: article.authorRole,
    },
    publisher: {
      '@type': 'Organization',
      name: 'The Blog Journal',
    },
    articleSection: category?.name || article.categorySlug,
    keywords: article.tags.join(', '),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': shareUrl,
    },
  };

  return (
    <>
      <SeoHead
        title={article.metaTitle || `${article.title} | The Blog Journal`}
        description={article.metaDescription || article.excerpt}
        canonicalPath={`/article/${article.slug}`}
        ogType="article"
        ogImage={article.featuredImage || undefined}
        structuredData={structuredData}
      />

      {/* Reading Progress Bar (Fixed 2px gold hairline) */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[2.5px] z-50 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#9A7B2C] dark:bg-[#C9A84C] origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${readingProgress})` }}
        />
      </div>

      <article className="pb-16">
        {/* Article Header */}
        <header className="max-w-4xl mx-auto px-5 sm:px-8 pt-12 lg:pt-16 pb-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#59554E] dark:text-[#A8A297] mb-5">
            <Link
              to={`/category/${article.categorySlug}`}
              className="font-semibold text-[#9A7B2C] dark:text-[#C9A84C] hover:underline"
            >
              {category?.name || article.categorySlug}
            </Link>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatEditorialDate(article.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.readingTimeMinutes} min read</span>
            {article.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sample Demo Edition</span>
              </>
            )}
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal leading-[1.08] tracking-tight mb-5">
            {article.title}
          </h1>

          <p className="text-lg sm:text-xl text-[#4A4640] dark:text-[#C2BCB1] leading-relaxed mb-8 max-w-3xl">
            {article.subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-5 pt-6 border-t border-[#E6E2DA] dark:border-[#24211D]">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 flex items-center justify-center bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#1E1B16] dark:text-[#C9A84C] font-serif text-sm border border-[#0E0E0E] dark:border-[#C9A84C]/40">
                {authorProfile?.initials ||
                  article.authorName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold">{article.authorName}</p>
                <p className="text-xs text-[#59554E] dark:text-[#A8A297]">
                  {article.authorRole}
                  {authorProfile ? ` · ${authorProfile.location}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void toggleBookmark(article)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                  saved
                    ? 'border-[#9A7B2C] text-[#9A7B2C] dark:border-[#C9A84C] dark:text-[#C9A84C] bg-[#9A7B2C]/5 dark:bg-[#C9A84C]/10'
                    : 'border-[#E6E2DA] dark:border-[#2A2722] text-[#4A4640] dark:text-[#C5BFB5] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                <span>{saved ? 'Bookmarked' : 'Bookmark'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722] text-[#4A4640] dark:text-[#C5BFB5] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </header>

        {/* Featured Media */}
        <figure className="max-w-6xl mx-auto px-5 sm:px-8 mb-12 lg:mb-16">
          <EditorialMedia
            src={article.featuredImage}
            alt={article.imageAlt}
            title={article.title}
            categoryLabel={category?.name || article.categorySlug}
            plateTheme={article.imagePlateTheme}
            plateIndex="Featured Plate"
            eager
            className="aspect-[16/9] w-full"
          />
          {article.imageCaption && (
            <figcaption className="mt-3 text-xs font-serif italic text-[#59554E] dark:text-[#A8A297]">
              {article.imageCaption}
            </figcaption>
          )}
        </figure>

        {/* Asymmetric Reading Grid: Body + Sticky Table of Contents */}
        <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Table of Contents (Left sticky rail on desktop) */}
          <aside className="lg:col-span-3 order-2 lg:order-1">
            <div className="lg:sticky lg:top-24 space-y-8">
              <nav aria-label="Table of contents" className="space-y-3">
                <p className="text-xs font-semibold text-[#9A7B2C] dark:text-[#C9A84C]">
                  Contents
                </p>
                <ol className="space-y-2.5 border-t border-[#E6E2DA] dark:border-[#24211D] pt-4 text-xs">
                  {article.sections.map((sec, idx) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className={`flex items-start gap-2.5 leading-snug transition-colors ${
                          activeSectionId === sec.id
                            ? 'text-[#0E0E0E] dark:text-[#F5F2EC] font-semibold'
                            : 'text-[#59554E] dark:text-[#A8A297] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C]'
                        }`}
                      >
                        <span className="font-mono text-[#9A7B2C] dark:text-[#C9A84C] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{sec.heading}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              {/* Social Sharing */}
              <div className="space-y-3 pt-4 border-t border-[#E6E2DA] dark:border-[#24211D]">
                <p className="text-xs font-semibold text-[#9A7B2C] dark:text-[#C9A84C]">
                  Share Essay
                </p>
                <div className="flex flex-col space-y-2 text-xs text-[#59554E] dark:text-[#B3ADA2]">
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="inline-flex items-center gap-2 py-1 hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC] text-left cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#9A7B2C] dark:text-[#C9A84C]" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Link copied' : 'Copy link'}</span>
                  </button>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1 hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]"
                  >
                    Share on X
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1 hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]"
                  >
                    Share on LinkedIn
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1 hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]"
                  >
                    Share on Facebook
                  </a>
                  <a
                    href={`mailto:?subject=${encodedTitle}&body=${encodedUrl}`}
                    className="inline-flex items-center gap-2 py-1 hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email article</span>
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Prose Column (65–75ch reading measure) */}
          <div className="lg:col-span-9 order-1 lg:order-2 max-w-[68ch] space-y-10">
            {article.sections.map((section, sectionIdx) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-5">
                {section.level === 2 ? (
                  <h2 className="font-serif text-3xl leading-tight font-normal pt-2">
                    {section.heading}
                  </h2>
                ) : (
                  <h3 className="font-serif text-2xl leading-snug font-normal pt-2">
                    {section.heading}
                  </h3>
                )}

                {section.paragraphs.map((paragraph, pIdx) => (
                  <p
                    key={pIdx}
                    className={`text-[16px] leading-[1.85] text-[#2B2824] dark:text-[#DDD8CF] ${
                      sectionIdx === 0 && pIdx === 0 ? 'editorial-drop-cap' : ''
                    }`}
                  >
                    {paragraph}
                  </p>
                ))}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="space-y-3 py-2 text-[15px] leading-relaxed text-[#2B2824] dark:text-[#DDD8CF]">
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-3">
                        <span className="font-mono text-xs text-[#9A7B2C] dark:text-[#C9A84C] pt-1 tabular-nums shrink-0">
                          {String(bIdx + 1).padStart(2, '0')}
                        </span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Hairline Pull Quote after first section */}
                {sectionIdx === 0 && article.pullQuote && (
                  <blockquote className="my-10 py-8 border-y border-[#D8D3C9] dark:border-[#2C2823] text-center px-4">
                    <p className="font-serif italic text-2xl sm:text-[26px] leading-snug text-[#0E0E0E] dark:text-[#F5F2EC]">
                      “{article.pullQuote}”
                    </p>
                  </blockquote>
                )}
              </section>
            ))}

            {/* Keywords / Tags (unboxed inline typography) */}
            {article.tags.length > 0 && (
              <div className="pt-8 border-t border-[#E6E2DA] dark:border-[#24211D] flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#59554E] dark:text-[#A8A297]">
                <span className="font-semibold text-[#0E0E0E] dark:text-[#F5F2EC]">Keywords:</span>
                {article.tags.map((tag, idx) => (
                  <span key={tag} className="inline-flex items-center gap-3">
                    <Link
                      to={`/articles?q=${encodeURIComponent(tag)}`}
                      className="hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors"
                    >
                      {tag}
                    </Link>
                    {idx < article.tags.length - 1 && <span aria-hidden="true">·</span>}
                  </span>
                ))}
              </div>
            )}

            {/* Demo Transparency Note */}
            {article.isDemo && (
              <div className="border border-[#E6E2DA] dark:border-[#2A2722] bg-white dark:bg-[#141414] p-5 text-xs text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                <strong className="text-[#0E0E0E] dark:text-[#F5F2EC] font-semibold">
                  Editorial Note:
                </strong>{' '}
                This article is sample demo content included to demonstrate layout, reading progress, structured metadata, and search indexing. Administrators may edit or replace it from the Admin Dashboard.
              </div>
            )}

            {/* Inline Newsletter Prompt */}
            <div className="pt-4">
              <NewsletterSection source="article" compact />
            </div>

            {/* Previous / Next Article Navigation */}
            <nav
              aria-label="Article pagination"
              className="pt-10 border-t border-[#E6E2DA] dark:border-[#24211D] grid grid-cols-1 sm:grid-cols-2 gap-8"
            >
              <div>
                {previousArticle && (
                  <Link
                    to={`/article/${previousArticle.slug}`}
                    className="group block space-y-2"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#9A7B2C] dark:text-[#C9A84C]">
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Previous Essay
                    </span>
                    <p className="font-serif text-xl leading-snug group-hover:text-[#9A7B2C] dark:group-hover:text-[#C9A84C] transition-colors">
                      {previousArticle.title}
                    </p>
                  </Link>
                )}
              </div>

              <div className="sm:text-right">
                {nextArticle && (
                  <Link
                    to={`/article/${nextArticle.slug}`}
                    className="group block space-y-2"
                  >
                    <span className="inline-flex items-center sm:justify-end gap-1.5 text-xs text-[#9A7B2C] dark:text-[#C9A84C]">
                      Next Essay
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    <p className="font-serif text-xl leading-snug group-hover:text-[#9A7B2C] dark:group-hover:text-[#C9A84C] transition-colors">
                      {nextArticle.title}
                    </p>
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </div>
      </article>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="border-t border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#11100E]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
            <div className="mb-10">
              <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C] mb-1.5">
                Further Reading
              </p>
              <h2 className="font-serif text-3xl font-normal">Related Articles</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedArticles.map((item, idx) => (
                <ArticleCard key={item.id} article={item} index={idx} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
