import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { NewsletterSection } from '../components/NewsletterSection';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { categories, articles } = useBlog();
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');

  const category = categories.find((c) => c.slug === slug);

  const categoryArticles = useMemo(() => {
    const items = articles.filter((a) => a.categorySlug === slug);
    return items.sort((a, b) => {
      if (sortBy === 'popular') {
        const sA = (a.isFeatured ? 4 : 0) + (a.isTrending ? 2 : 0);
        const sB = (b.isFeatured ? 4 : 0) + (b.isTrending ? 2 : 0);
        if (sB !== sA) return sB - sA;
      }
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  }, [articles, slug, sortBy]);

  if (!category) {
    return (
      <section className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center space-y-5">
        <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">Archive</p>
        <h1 className="font-serif text-4xl">Category not found</h1>
        <p className="text-sm text-[#59554E] dark:text-[#A8A297]">
          The requested discipline does not exist in our current index.
        </p>
        <Link
          to="/articles"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B]"
        >
          <ArrowLeft className="w-4 h-4" />
          Browse All Articles
        </Link>
      </section>
    );
  }

  return (
    <>
      <SeoHead
        title={`${category.name} | The Blog Journal`}
        description={category.description}
        canonicalPath={`/category/${category.slug}`}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${category.name} — The Blog Journal`,
          description: category.description,
        }}
      />

      <section className="border-b border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#11100E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-16">
          <Link
            to="/articles"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#59554E] dark:text-[#A8A297] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Categories
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">
                Category Archive
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal">{category.name}</h1>
              <p className="text-base text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                {category.description}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="text-xs text-[#736D63] dark:text-[#9C968B] tabular-nums">
                {categoryArticles.length} {categoryArticles.length === 1 ? 'essay' : 'essays'}
              </span>
              <select
                aria-label="Sort category articles"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'latest' | 'popular')}
                className="px-3.5 py-2 text-xs bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722] text-[#0E0E0E] dark:text-[#F5F2EC] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
              >
                <option value="latest">Latest First</option>
                <option value="popular">Popular (Featured)</option>
              </select>
            </div>
          </div>

          {/* Quick Category Switcher */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-8 mt-8 border-t border-[#E6E2DA] dark:border-[#24211D] text-xs">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={
                  cat.slug === category.slug
                    ? 'font-semibold text-[#9A7B2C] dark:text-[#C9A84C] underline underline-offset-4'
                    : 'text-[#59554E] dark:text-[#A8A297] hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]'
                }
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-16">
        {categoryArticles.length === 0 ? (
          <div className="py-16 text-center border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] px-6 space-y-3">
            <h2 className="font-serif text-2xl">No essays published in {category.name} yet</h2>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297]">
              Explore our other editorial disciplines or add a new post from the Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {categoryArticles.map((article, idx) => (
              <ArticleCard key={article.id} article={article} index={idx} />
            ))}
          </div>
        )}
      </section>

      <NewsletterSection source="homepage" />
    </>
  );
}
