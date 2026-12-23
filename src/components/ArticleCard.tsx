import { Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBlog } from '../context/BlogContext';
import { formatEditorialDate, type ArticleRecord } from '../types/blog';
import { EditorialMedia } from './EditorialMedia';

interface ArticleCardProps {
  article: ArticleRecord;
  index?: number;
  variant?: 'grid' | 'compact';
}

export function ArticleCard({ article, index = 0, variant = 'grid' }: ArticleCardProps) {
  const { categories, isBookmarked, toggleBookmark } = useBlog();
  const categoryName = categories.find((c) => c.slug === article.categorySlug)?.name || article.categorySlug;
  const saved = isBookmarked(article.id);
  const plateIndex = `No. ${String(index + 1).padStart(2, '0')}`;

  if (variant === 'compact') {
    return (
      <article className="group py-5 border-b border-[#E6E2DA] dark:border-[#24211D] last:border-b-0 flex gap-5 items-start">
        <span className="font-mono text-sm text-[#9A7B2C] dark:text-[#C9A84C] tabular-nums pt-0.5 shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#59554E] dark:text-[#A8A297]">
            <Link
              to={`/category/${article.categorySlug}`}
              className="text-[#9A7B2C] dark:text-[#C9A84C] hover:underline"
            >
              {categoryName}
            </Link>
            <span aria-hidden="true">·</span>
            <span>{article.readingTimeMinutes} min read</span>
            {article.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Demo Edition</span>
              </>
            )}
          </div>
          <h3 className="font-serif text-xl leading-snug">
            <Link
              to={`/article/${article.slug}`}
              className="hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors"
            >
              {article.title}
            </Link>
          </h3>
          <p className="text-xs text-[#59554E] dark:text-[#A8A297]">
            By {article.authorName} · {formatEditorialDate(article.publishedAt)}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col h-full">
      <Link to={`/article/${article.slug}`} className="block mb-4 overflow-hidden">
        <EditorialMedia
          src={article.featuredImage}
          alt={article.imageAlt}
          title={article.title}
          categoryLabel={categoryName}
          plateTheme={article.imagePlateTheme}
          plateIndex={plateIndex}
          className="aspect-[4/3] w-full"
          imgClassName="group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#59554E] dark:text-[#A8A297]">
          <Link
            to={`/category/${article.categorySlug}`}
            className="font-medium text-[#9A7B2C] dark:text-[#C9A84C] hover:underline"
          >
            {categoryName}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{article.readingTimeMinutes} min read</span>
          {article.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span>Demo</span>
            </>
          )}
        </div>
        <button
          type="button"
          aria-label={saved ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
          onClick={() => void toggleBookmark(article)}
          className={`p-1.5 transition-colors cursor-pointer shrink-0 ${
            saved
              ? 'text-[#9A7B2C] dark:text-[#C9A84C]'
              : 'text-[#7A7469] hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]'
          }`}
        >
          <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <h3 className="font-serif text-[22px] leading-snug mb-2">
        <Link
          to={`/article/${article.slug}`}
          className="hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors"
        >
          {article.title}
        </Link>
      </h3>

      <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed mb-4 line-clamp-2">
        {article.excerpt}
      </p>

      <div className="mt-auto pt-3 border-t border-[#E6E2DA] dark:border-[#24211D] flex items-center justify-between text-xs text-[#59554E] dark:text-[#A8A297]">
        <span>{article.authorName}</span>
        <span className="tabular-nums">{formatEditorialDate(article.publishedAt)}</span>
      </div>
    </article>
  );
}
