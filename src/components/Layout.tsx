import { Bookmark, Check, Menu, Moon, Search, Sun, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useBlog } from '../context/BlogContext';
import type { ArticleRecord } from '../types/blog';

interface LayoutProps {
  children: ReactNode;
  showUtilityBar?: boolean;
}

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Articles', to: '/articles' },
  { label: 'Categories', to: '/#categories' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function Layout({ children, showUtilityBar = true }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    categories,
    bookmarks,
    bookmarksDrawerOpen,
    setBookmarksDrawerOpen,
    articles,
    toggleBookmark,
    cookiePreference,
    setCookiePreference,
    resetCookiePreference,
  } = useBlog();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (trimmed) {
      navigate(`/articles?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/articles');
    }
  };

  const isNavActive = (to: string) => {
    if (to === '/') return location.pathname === '/' && !location.hash;
    if (to === '/#categories') return location.pathname.startsWith('/category/') || location.hash === '#categories';
    return location.pathname === to;
  };

  const handleCategoriesClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (location.pathname === '/') {
      e.preventDefault();
      document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
      setMobileMenuOpen(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#0E0E0E] dark:bg-[#0B0B0B] dark:text-[#F5F2EC] transition-colors duration-200">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E6E2DA] dark:border-[#24211D] bg-[#FAF9F6]/95 dark:bg-[#0B0B0B]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-serif text-xl sm:text-[22px] font-semibold tracking-tight text-[#0E0E0E] dark:text-[#F5F2EC] whitespace-nowrap shrink-0"
          >
            The Blog Journal
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#59554E] dark:text-[#B3ADA2]"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={item.label === 'Categories' ? handleCategoriesClick : undefined}
                data-active={isNavActive(item.to)}
                className={`nav-link-underline whitespace-nowrap shrink-0 transition-colors ${
                  isNavActive(item.to)
                    ? 'text-[#0E0E0E] dark:text-[#F5F2EC]'
                    : 'hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/admin"
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:bg-[#9A7B2C] dark:hover:bg-[#DEC06B] transition-colors whitespace-nowrap shrink-0"
            >
              Admin
            </Link>
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#0E0E0E] dark:text-[#F5F2EC] border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E6E2DA] dark:border-[#24211D] bg-[#FAF9F6] dark:bg-[#0B0B0B] px-5 py-6 space-y-5">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#736D63] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search essays or topics..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#141414] border border-[#E6E2DA] dark:border-[#2A2722] text-[#0E0E0E] dark:text-[#F5F2EC] placeholder:text-[#7A7469] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
              />
            </form>

            <nav className="flex flex-col space-y-3" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={item.label === 'Categories' ? handleCategoriesClick : undefined}
                  className="py-1.5 text-base font-medium text-[#0E0E0E] dark:text-[#F5F2EC] border-b border-[#E6E2DA]/60 dark:border-[#24211D]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/admin"
                className="py-1.5 text-base font-medium text-[#9A7B2C] dark:text-[#C9A84C]"
              >
                Admin Dashboard
              </Link>
            </nav>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 text-sm text-[#59554E] dark:text-[#B3ADA2] cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setBookmarksDrawerOpen(true);
                }}
                className="inline-flex items-center gap-2 text-sm text-[#59554E] dark:text-[#B3ADA2] cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                <span className="tabular-nums">Saved ({bookmarks.length})</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Editorial Utility Ribbon (Search, Theme Switch, Bookmarks) */}
      {showUtilityBar && (
        <div className="border-b border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#11100E]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-4">
            <p className="hidden lg:block text-xs text-[#59554E] dark:text-[#A8A297]">
              Independent essays across nine disciplines · Light &amp; dark reading editions
            </p>

            <div className="flex items-center gap-4 w-full lg:w-auto justify-between lg:justify-end">
              <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:flex-initial sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#736D63] dark:text-[#A8A297] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search articles"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Search title or keyword..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAF9F6] dark:bg-[#191816] border border-[#E6E2DA] dark:border-[#2A2722] text-[#0E0E0E] dark:text-[#F5F2EC] placeholder:text-[#7A7469] focus:outline-none focus:border-[#9A7B2C] dark:focus:border-[#C9A84C]"
                />
              </form>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setBookmarksDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#59554E] dark:text-[#C5BFB5] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Saved ({bookmarks.length})</span>
                </button>

                <button
                  type="button"
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#59554E] dark:text-[#C5BFB5] hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] border border-[#E6E2DA] dark:border-[#2A2722] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Luxury Editorial Footer */}
      <footer className="border-t border-[#E6E2DA] dark:border-[#24211D] bg-[#10100F] text-[#E9E4DA]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-[#292622]">
            <div className="md:col-span-4 space-y-4">
              <Link to="/" className="font-serif text-2xl font-semibold text-[#F5F2EC]">
                The Blog Journal
              </Link>
              <p className="text-sm text-[#B3ADA2] leading-relaxed max-w-sm">
                A modern luxury digital publication dedicated to thoughtful long-form essays, enduring craft, and disciplined editorial standards.
              </p>
              <p className="text-xs text-[#C9A84C]">
                Sample editorial editions are labeled transparently as demo content.
              </p>
            </div>

            <div className="md:col-span-4">
              <h2 className="text-xs font-semibold tracking-wider text-[#C9A84C] mb-4">
                Categories
              </h2>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#D6D0C5]">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/category/${cat.slug}`}
                      className="hover:text-[#C9A84C] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="text-xs font-semibold tracking-wider text-[#C9A84C] mb-4">
                Publication
              </h2>
              <ul className="space-y-2.5 text-sm text-[#D6D0C5]">
                <li><Link to="/" className="hover:text-[#C9A84C] transition-colors">Home</Link></li>
                <li><Link to="/articles" className="hover:text-[#C9A84C] transition-colors">All Articles</Link></li>
                <li><Link to="/about" className="hover:text-[#C9A84C] transition-colors">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-[#C9A84C] transition-colors">Contact</Link></li>
                <li><Link to="/admin" className="hover:text-[#C9A84C] transition-colors">Admin Portal</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="text-xs font-semibold tracking-wider text-[#C9A84C] mb-4">
                Legal &amp; Indexing
              </h2>
              <ul className="space-y-2.5 text-sm text-[#D6D0C5]">
                <li><Link to="/privacy" className="hover:text-[#C9A84C] transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#C9A84C] transition-colors">Terms of Service</Link></li>
                <li><a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A84C] transition-colors">XML Sitemap</a></li>
                <li><a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A84C] transition-colors">Robots.txt</a></li>
                <li>
                  <button
                    type="button"
                    onClick={resetCookiePreference}
                    className="hover:text-[#C9A84C] transition-colors cursor-pointer text-left"
                  >
                    Cookie Preferences
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9C968B]">
            <p>© {new Date().getFullYear()} The Blog Journal. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <Link to="/privacy" className="hover:text-[#F5F2EC] transition-colors">Privacy</Link>
              <span aria-hidden="true">·</span>
              <Link to="/terms" className="hover:text-[#F5F2EC] transition-colors">Terms</Link>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={toggleTheme}
                className="hover:text-[#F5F2EC] transition-colors cursor-pointer"
              >
                {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Bookmarks Slide-over Drawer */}
      {bookmarksDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            aria-hidden="true"
            onClick={() => setBookmarksDrawerOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
          />
          <aside
            aria-label="Saved reading list"
            className="relative z-10 w-full max-w-md bg-[#FAF9F6] dark:bg-[#11100E] border-l border-[#E6E2DA] dark:border-[#2A2722] flex flex-col h-full"
          >
            <div className="px-6 py-5 border-b border-[#E6E2DA] dark:border-[#2A2722] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl">Saved Reading List</h2>
                <p className="text-xs text-[#59554E] dark:text-[#A8A297] mt-0.5 tabular-nums">
                  {bookmarks.length} {bookmarks.length === 1 ? 'article' : 'articles'} bookmarked
                </p>
              </div>
              <button
                type="button"
                aria-label="Close reading list"
                onClick={() => setBookmarksDrawerOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center border border-[#E6E2DA] dark:border-[#2A2722] hover:border-[#9A7B2C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {bookmarks.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <Bookmark className="w-6 h-6 mx-auto text-[#9A7B2C] dark:text-[#C9A84C]" />
                  <p className="text-sm text-[#59554E] dark:text-[#A8A297]">
                    No saved articles yet. Bookmark any essay while reading to return to it later.
                  </p>
                </div>
              ) : (
                bookmarks.map((item) => {
                  const matched = articles.find((a) => a.id === item.articleId);
                  const catName = categories.find((c) => c.slug === item.categorySlug)?.name || item.categorySlug;
                  return (
                    <div
                      key={item.articleId}
                      className="pb-4 border-b border-[#E6E2DA] dark:border-[#24211D] flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-[#9A7B2C] dark:text-[#C9A84C] mb-1">
                          {catName}
                        </p>
                        <Link
                          to={`/article/${item.articleSlug}`}
                          onClick={() => setBookmarksDrawerOpen(false)}
                          className="font-serif text-base leading-snug hover:text-[#9A7B2C] dark:hover:text-[#C9A84C] transition-colors block"
                        >
                          {item.title}
                        </Link>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.title} from bookmarks`}
                        onClick={() => {
                          if (matched) {
                            void toggleBookmark(matched);
                          } else {
                            void toggleBookmark({
                              id: item.articleId,
                              slug: item.articleSlug,
                              title: item.title,
                              categorySlug: item.categorySlug,
                            } as ArticleRecord);
                          }
                        }}
                        className="p-2 text-[#736D63] hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {bookmarks.length > 0 && (
              <div className="p-6 border-t border-[#E6E2DA] dark:border-[#2A2722]">
                <Link
                  to="/articles?bookmarks=true"
                  onClick={() => setBookmarksDrawerOpen(false)}
                  className="block w-full text-center py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:opacity-90 transition-opacity"
                >
                  Open Full Reading List
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Cookie Notice Bar (Compact, respectful of mobile height cap) */}
      {cookiePreference === null && (
        <div
          role="region"
          aria-label="Cookie notice"
          className="fixed bottom-0 inset-x-0 z-40 border-t border-[#D8D3C9] dark:border-[#2C2823] bg-[#FFFFFF]/95 dark:bg-[#141311]/95 backdrop-blur-sm"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <p className="text-xs text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
              We use essential storage for theme preferences, saved bookmarks, and secure sign-in.{' '}
              <Link to="/privacy" className="underline text-[#9A7B2C] dark:text-[#C9A84C]">
                Privacy Policy
              </Link>
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCookiePreference('essential')}
                className="px-3.5 py-1.5 text-xs font-medium border border-[#D8D3C9] dark:border-[#34302A] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C] transition-colors cursor-pointer whitespace-nowrap"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => setCookiePreference('accepted')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
