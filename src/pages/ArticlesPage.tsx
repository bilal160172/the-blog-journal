import { Bookmark, Search, X } from 'lucide-react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { NewsletterSection } from '../components/NewsletterSection';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';

type SortOption = 'latest' | 'popular' | 'oldest' | 'reading-time';

export function ArticlesPage() {
  const { articles, categories, authors, isBookmarked } = useBlog();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('category') || 'all';
  const selectedAuthor = searchParams.get('author') || 'all';
  const sortBy = (searchParams.get('sort') as SortOption) || 'latest';
  const bookmarksOnly = searchParams.get('bookmarks') === 'true';

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles
      .filter((art) => {
        if (bookmarksOnly && !isBookmarked(art.id)) return false;
        if (selectedCategory !== 'all' && art.categorySlug !== selectedCategory) return false;
        if (selectedAuthor !== 'all' && art.authorId !== selectedAuthor) return false;
        if (!q) return true;
        const haystack = [
          art.title,
          art.subtitle,
          art.excerpt,
          art.authorName,
          art.categorySlug.replace(/-/g, ' '),
          ...art.tags,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return a.publishedAt.localeCompare(b.publishedAt);
        if (sortBy === 'reading-time') return a.readingTimeMinutes - b.readingTimeMinutes;
        if (sortBy === 'popular') {
          const scoreA = (a.isFeatured ? 4 : 0) + (a.isTrending ? 2 : 0);
          const scoreB = (b.isFeatured ? 4 : 0) + (b.isTrending ? 2 : 0);
          if (scoreB !== scoreA) return scoreB - scoreA;
          return b.publishedAt.localeCompare(a.publishedAt);
        }
        return b.publishedAt.localeCompare(a.publishedAt);
      });
  }, [articles, bookmarksOnly, isBookmarked, query, selectedAuthor, selectedCategory, sortBy]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedCategory !== 'all' ||
    selectedAuthor !== 'all' ||
    bookmarksOnly;

  return (
    <>
      <SeoHead
        title="Archive & Search | The Blog Journal"
        description="Search and filter essays by title, keywords, author, and category across The Blog Journal editorial archive."
        canonicalPath="/articles"
      />

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
        <div className="max-w-2xl mb-10 space-y-3">
          <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">
            {bookmarksOnly ? 'Personal Reading List' : 'Editorial Archive'}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-tight">
            {bookmarksOnly ? 'Saved Articles' : 'Explore All Essays'}
          </h1>
          <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
            Search by title, keyword, tag, or author. Sort chronologically or by editorial curation rank.
          </p>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="border-y border-[#E6E2DA] dark:border-[#24211D] py-6 mb-10 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#736D63] dark:text-[#A8A297] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search articles by title or keywords"
                value={query}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder="Search title, keywords, tags, or author..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722] text-[#0E0E0E] dark:text-[#F5F2EC] placeholder:text-[#7A7469] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by author"
                value={selectedAuthor}
                onChange={(e) => updateParam('author', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722] text-[#0E0E0E] dark:text-[#F5F2EC] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
              >
                <option value="all">All Authors</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Sort articles"
                value={sortBy}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722] text-[#0E0E0E] dark:text-[#F5F2EC] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
              >
                <option value="latest">Latest First</option>
                <option value="popular">Popular (Featured)</option>
                <option value="oldest">Oldest First</option>
                <option value="reading-time">Shortest Read</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => updateParam('bookmarks', bookmarksOnly ? 'false' : 'true')}
                className={`w-full h-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  bookmarksOnly
                    ? 'bg-[#0E0E0E] text-[#FAF9F6] border-[#0E0E0E] dark:bg-[#C9A84C] dark:text-[#0B0B0B] dark:border-[#C9A84C]'
                    : 'bg-white dark:bg-[#141414] border-[#D8D3C9] dark:border-[#2A2722] text-[#4A4640] dark:text-[#C5BFB5] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={bookmarksOnly ? 'currentColor' : 'none'} />
                Saved Only
              </button>
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Category filter">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => updateParam('category', 'all')}
              className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-[#0E0E0E] text-[#FAF9F6] border-[#0E0E0E] dark:bg-[#C9A84C] dark:text-[#0B0B0B] dark:border-[#C9A84C]'
                  : 'border-[#E6E2DA] dark:border-[#2A2722] text-[#59554E] dark:text-[#B3ADA2] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]'
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.slug}
                onClick={() => updateParam('category', cat.slug)}
                className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat.slug
                    ? 'bg-[#0E0E0E] text-[#FAF9F6] border-[#0E0E0E] dark:bg-[#C9A84C] dark:text-[#0B0B0B] dark:border-[#C9A84C]'
                    : 'border-[#E6E2DA] dark:border-[#2A2722] text-[#59554E] dark:text-[#B3ADA2] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-[#59554E] dark:text-[#A8A297]">
            <span className="tabular-nums">
              Showing {filteredArticles.length} {filteredArticles.length === 1 ? 'article' : 'articles'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-[#9A7B2C] dark:text-[#C9A84C] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Results Grid */}
        {filteredArticles.length === 0 ? (
          <div className="py-20 text-center space-y-4 border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] px-6">
            <h2 className="font-serif text-2xl">No matching essays found</h2>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297] max-w-md mx-auto">
              {bookmarksOnly
                ? 'You have not bookmarked any articles matching this filter yet.'
                : 'Try adjusting your search keywords, selecting another category, or resetting active filters.'}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-5 py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] cursor-pointer"
            >
              Show All Articles
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {filteredArticles.map((article, idx) => (
              <ArticleCard key={article.id} article={article} index={idx} />
            ))}
          </div>
        )}
      </section>

      <NewsletterSection source="homepage" />
    </>
  );
}
