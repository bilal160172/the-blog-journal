import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EditorialMedia } from '../components/EditorialMedia';
import { SeoHead } from '../components/SeoHead';
import { useBlog } from '../context/BlogContext';
import { EDITORIAL_LIBRARY_IMAGES } from '../data/seedContent';
import { uploadEditorialImage } from '../lib/media';
import {
  countArticleWords,
  estimateReadingTime,
  formatEditorialDate,
  SLUG_PATTERN,
  toSlug,
  type ArticleRecord,
  type ArticleSection,
  type CategoryRecord,
  type ContactMessageRecord,
  type ImagePlateTheme,
  type NewsletterSubscriberRecord,
} from '../types/blog';

type AdminTab = 'overview' | 'articles' | 'categories' | 'newsletter' | 'messages' | 'seo';

interface SectionDraft {
  id: string;
  heading: string;
  level: 2 | 3;
  bodyText: string;
  bulletsText: string;
}

interface ArticleFormState {
  id: string;
  isNew: boolean;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  categorySlug: string;
  authorId: string;
  publishedAt: string;
  featuredImage: string;
  imageAlt: string;
  imageCaption: string;
  imagePlateTheme: ImagePlateTheme;
  tagsText: string;
  pullQuote: string;
  status: 'published' | 'draft';
  isFeatured: boolean;
  isTrending: boolean;
  isDemo: boolean;
  metaTitle: string;
  metaDescription: string;
  sections: SectionDraft[];
}

function emptySectionDraft(idx: number): SectionDraft {
  return {
    id: `section-${idx + 1}`,
    heading: '',
    level: 2,
    bodyText: '',
    bulletsText: '',
  };
}

function createEmptyArticleForm(defaultCategorySlug: string, defaultAuthorId: string): ArticleFormState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: '',
    isNew: true,
    title: '',
    slug: '',
    subtitle: '',
    excerpt: '',
    categorySlug: defaultCategorySlug || 'technology',
    authorId: defaultAuthorId || 'claire-bennett',
    publishedAt: today,
    featuredImage: EDITORIAL_LIBRARY_IMAGES[0].url,
    imageAlt: EDITORIAL_LIBRARY_IMAGES[0].alt,
    imageCaption: '',
    imagePlateTheme: 'obsidian',
    tagsText: '',
    pullQuote: '',
    status: 'draft',
    isFeatured: false,
    isTrending: false,
    isDemo: false,
    metaTitle: '',
    metaDescription: '',
    sections: [emptySectionDraft(0)],
  };
}

function articleToForm(article: ArticleRecord): ArticleFormState {
  return {
    id: article.id,
    isNew: false,
    title: article.title,
    slug: article.slug,
    subtitle: article.subtitle,
    excerpt: article.excerpt,
    categorySlug: article.categorySlug,
    authorId: article.authorId,
    publishedAt: article.publishedAt,
    featuredImage: article.featuredImage,
    imageAlt: article.imageAlt,
    imageCaption: article.imageCaption,
    imagePlateTheme: article.imagePlateTheme,
    tagsText: article.tags.join(', '),
    pullQuote: article.pullQuote,
    status: article.status,
    isFeatured: article.isFeatured,
    isTrending: article.isTrending,
    isDemo: article.isDemo,
    metaTitle: article.metaTitle,
    metaDescription: article.metaDescription,
    sections: article.sections.map((sec) => ({
      id: sec.id,
      heading: sec.heading,
      level: sec.level,
      bodyText: sec.paragraphs.join('\n\n'),
      bulletsText: (sec.bullets ?? []).join('\n'),
    })),
  };
}

export function AdminPage() {
  const {
    authReady,
    user,
    isAdmin,
    adminCheckComplete,
    signInWithGoogle,
    signOutUser,
    isDatabaseInitialized,
    categories,
    authors,
    articles: publicArticles,
    syncDemoToFirestore,
    loadAdminArticles,
    saveArticle,
    deleteArticle,
    saveCategory,
    deleteCategory,
    loadSubscribers,
    deleteSubscriber,
    loadContactMessages,
    updateContactMessageStatus,
    deleteContactMessage,
  } = useBlog();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [adminArticles, setAdminArticles] = useState<ArticleRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Filters for Articles tab
  const [articleQuery, setArticleQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Article Editor modal/panel state
  const [editorForm, setEditorForm] = useState<ArticleFormState | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category editor state
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catOrder, setCatOrder] = useState<number>(categories.length + 1);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Inline deletion confirmation
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'article' | 'category' | 'subscriber' | 'message';
    id: string;
    label: string;
  } | null>(null);

  const showNotice = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const refreshAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdmin(true);
    try {
      const [arts, subs, msgs] = await Promise.all([
        loadAdminArticles(),
        loadSubscribers(),
        loadContactMessages(),
      ]);
      setAdminArticles(arts);
      setSubscribers(subs);
      setMessages(msgs);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to load administrator records.',
      );
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAdmin, loadAdminArticles, loadSubscribers, loadContactMessages]);

  useEffect(() => {
    if (isAdmin && adminCheckComplete) {
      void refreshAdminData();
    }
  }, [isAdmin, adminCheckComplete, refreshAdminData]);

  const displayedArticles = isDatabaseInitialized ? adminArticles : adminArticles.length > 0 ? adminArticles : publicArticles;

  const filteredAdminArticles = useMemo(() => {
    const q = articleQuery.trim().toLowerCase();
    return displayedArticles.filter((art) => {
      if (statusFilter !== 'all' && art.status !== statusFilter) return false;
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.categorySlug.toLowerCase().includes(q) ||
        art.authorName.toLowerCase().includes(q)
      );
    });
  }, [displayedArticles, articleQuery, statusFilter]);

  const stats = useMemo(() => {
    const published = displayedArticles.filter((a) => a.status === 'published').length;
    const drafts = displayedArticles.filter((a) => a.status === 'draft').length;
    const totalWords = displayedArticles.reduce(
      (sum, art) => sum + countArticleWords(art.sections),
      0,
    );
    const unreadMessages = messages.filter((m) => m.status === 'new').length;
    return {
      totalArticles: displayedArticles.length,
      published,
      drafts,
      categories: categories.length,
      totalWords,
      subscribers: subscribers.length,
      messages: messages.length,
      unreadMessages,
    };
  }, [displayedArticles, categories.length, subscribers.length, messages]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow popups and try again.',
      );
    }
  };

  const handleSyncDemo = async () => {
    setSyncing(true);
    try {
      await syncDemoToFirestore();
      await refreshAdminData();
      showNotice('ok', 'All 9 categories and 9 demo articles synced to Firestore.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to sync demo catalog.');
    } finally {
      setSyncing(false);
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editorForm) return;
    if (!file.type.startsWith('image/')) {
      showNotice('error', 'Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    setUploadingImage(true);
    try {
      const mediaRef = await uploadEditorialImage(file);
      setEditorForm((prev) => (prev ? { ...prev, featuredImage: mediaRef } : prev));
      showNotice('ok', 'Featured image compressed and uploaded securely.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveArticle = async (e: FormEvent) => {
    e.preventDefault();
    if (!editorForm) return;

    const cleanSlug = toSlug(editorForm.slug || editorForm.title);
    if (editorForm.title.trim().length < 4) {
      showNotice('error', 'Title must be at least 4 characters.');
      return;
    }
    if (!SLUG_PATTERN.test(cleanSlug)) {
      showNotice('error', 'Slug may only contain lowercase letters, numbers, and hyphens.');
      return;
    }
    if (editorForm.subtitle.trim().length < 4) {
      showNotice('error', 'Subtitle must be at least 4 characters.');
      return;
    }
    if (editorForm.excerpt.trim().length < 10) {
      showNotice('error', 'Excerpt must be at least 10 characters.');
      return;
    }

    const builtSections: ArticleSection[] = editorForm.sections
      .map((sec, idx) => {
        const heading = sec.heading.trim() || `Section ${idx + 1}`;
        const paragraphs = sec.bodyText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        const bullets = sec.bulletsText
          .split('\n')
          .map((b) => b.trim())
          .filter(Boolean);
        return {
          id: toSlug(sec.id || heading) || `section-${idx + 1}`,
          heading: heading.slice(0, 140),
          level: sec.level,
          paragraphs: paragraphs.length > 0 ? paragraphs : ['Draft content pending editorial review.'],
          ...(bullets.length > 0 ? { bullets } : {}),
        };
      })
      .slice(0, 20);

    if (builtSections.length === 0) {
      showNotice('error', 'Please add at least one article section.');
      return;
    }

    const author = authors.find((a) => a.id === editorForm.authorId) || authors[0];
    const tags = editorForm.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    const recordId = editorForm.isNew ? cleanSlug : editorForm.id;
    const readingTimeMinutes = estimateReadingTime(builtSections);

    setSavingArticle(true);
    try {
      await saveArticle(
        {
          id: recordId,
          title: editorForm.title.trim(),
          slug: cleanSlug,
          subtitle: editorForm.subtitle.trim(),
          excerpt: editorForm.excerpt.trim(),
          categorySlug: editorForm.categorySlug,
          authorId: author.id,
          authorName: author.name,
          authorRole: author.role,
          publishedAt: editorForm.publishedAt,
          readingTimeMinutes,
          featuredImage: editorForm.featuredImage.trim(),
          imageAlt: editorForm.imageAlt.trim() || editorForm.title.trim(),
          imageCaption: editorForm.imageCaption.trim(),
          imagePlateTheme: editorForm.imagePlateTheme,
          tags,
          sections: builtSections,
          pullQuote: editorForm.pullQuote.trim(),
          status: editorForm.status,
          isFeatured: editorForm.isFeatured,
          isTrending: editorForm.isTrending,
          isDemo: editorForm.isDemo,
          metaTitle: editorForm.metaTitle.trim() || `${editorForm.title.trim()} | The Blog Journal`,
          metaDescription: editorForm.metaDescription.trim() || editorForm.excerpt.trim().slice(0, 160),
        },
        editorForm.isNew,
      );
      setEditorForm(null);
      await refreshAdminData();
      showNotice(
        'ok',
        editorForm.isNew ? 'Article saved successfully.' : 'Article changes published.',
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleQuickStatusToggle = async (article: ArticleRecord) => {
    try {
      await saveArticle(
        {
          ...article,
          status: article.status === 'published' ? 'draft' : 'published',
        },
        false,
      );
      await refreshAdminData();
      showNotice(
        'ok',
        `Article moved to ${article.status === 'published' ? 'draft' : 'published'}.`,
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    const slug = toSlug(catSlug || catName);
    if (catName.trim().length < 2 || !SLUG_PATTERN.test(slug)) {
      showNotice('error', 'Enter a valid category name and slug.');
      return;
    }
    if (catDescription.trim().length < 5) {
      showNotice('error', 'Category description must be at least 5 characters.');
      return;
    }
    try {
      const cat: CategoryRecord = {
        id: editingCatId || slug,
        name: catName.trim(),
        slug,
        description: catDescription.trim(),
        sortOrder: Number.isFinite(catOrder) ? catOrder : categories.length + 1,
      };
      await saveCategory(cat, !editingCatId);
      setCatName('');
      setCatSlug('');
      setCatDescription('');
      setCatOrder(categories.length + 2);
      setEditingCatId(null);
      showNotice('ok', editingCatId ? 'Category updated.' : 'Category created.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to save category.');
    }
  };

  const handleConfirmedDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.kind === 'article') {
        await deleteArticle(confirmDelete.id);
        await refreshAdminData();
      } else if (confirmDelete.kind === 'category') {
        await deleteCategory(confirmDelete.id);
      } else if (confirmDelete.kind === 'subscriber') {
        await deleteSubscriber(confirmDelete.id);
        setSubscribers((prev) => prev.filter((s) => s.id !== confirmDelete.id));
      } else if (confirmDelete.kind === 'message') {
        await deleteContactMessage(confirmDelete.id);
        setMessages((prev) => prev.filter((m) => m.id !== confirmDelete.id));
      }
      showNotice('ok', `Deleted "${confirmDelete.label}".`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Deletion failed.');
    } finally {
      setConfirmDelete(null);
    }
  };

  const exportSubscribersCsv = () => {
    const header = 'email,source,subscribed_at';
    const rows = subscribers.map((s) =>
      [s.email, s.source, s.createdAt || ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-blog-journal-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const generatedSitemapXml = useMemo(() => {
    const origin = window.location.origin;
    const urls = [
      `${origin}/`,
      `${origin}/articles`,
      `${origin}/about`,
      `${origin}/contact`,
      `${origin}/privacy`,
      `${origin}/terms`,
      ...categories.map((c) => `${origin}/category/${c.slug}`),
      ...displayedArticles
        .filter((a) => a.status === 'published')
        .map((a) => `${origin}/article/${a.slug}`),
    ];
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((loc) => `  <url>\n    <loc>${loc}</loc>\n  </url>`)
      .join('\n')}\n</urlset>`;
  }, [categories, displayedArticles]);

  const downloadSitemap = () => {
    const blob = new Blob([generatedSitemapXml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading auth state
  if (!authReady || !adminCheckComplete) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center">
        <p className="text-sm text-[#59554E] dark:text-[#A8A297]">Verifying session credentials...</p>
      </div>
    );
  }

  // Signed-out gate
  if (!user) {
    return (
      <>
        <SeoHead
          title="Admin Sign In | The Blog Journal"
          description="Secure editorial dashboard sign-in for The Blog Journal administrators."
          canonicalPath="/admin"
        />
        <section className="max-w-lg mx-auto px-5 sm:px-8 py-20 lg:py-28">
          <div className="border border-[#E6E2DA] dark:border-[#2A2722] bg-white dark:bg-[#141414] p-8 sm:p-10 space-y-6">
            <div className="w-12 h-12 flex items-center justify-center border border-[#9A7B2C] dark:border-[#C9A84C] text-[#9A7B2C] dark:text-[#C9A84C]">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">
                Editorial Administration
              </p>
              <h1 className="font-serif text-3xl font-normal">Sign in to manage The Blog Journal</h1>
              <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                Publishing, category curation, subscriber records, and reader inquiries are protected by verified Google authentication and database security rules.
              </p>
            </div>
            {authError && (
              <p role="alert" className="text-xs text-[#9E2A2B] dark:text-[#E88D8D]">
                {authError}
              </p>
            )}
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-3 px-5 text-sm font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:bg-[#9A7B2C] dark:hover:bg-[#DEC06B] transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
            <div className="pt-4 border-t border-[#E6E2DA] dark:border-[#24211D] text-center">
              <Link to="/" className="text-xs text-[#59554E] dark:text-[#A8A297] hover:underline">
                Return to public journal
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  // Signed in, but NOT authorized admin
  if (!isAdmin) {
    return (
      <>
        <SeoHead
          title="Unauthorized | The Blog Journal Admin"
          description="Administrator authorization required."
          canonicalPath="/admin"
        />
        <section className="max-w-lg mx-auto px-5 sm:px-8 py-20 lg:py-28">
          <div className="border border-[#E6E2DA] dark:border-[#2A2722] bg-white dark:bg-[#141414] p-8 sm:p-10 space-y-5">
            <p className="text-xs font-medium text-[#9E2A2B] dark:text-[#E88D8D]">Access Restricted</p>
            <h1 className="font-serif text-3xl font-normal">Administrator role required</h1>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
              Signed in as <strong>{user.email}</strong>. Only verified editorial owner accounts can create, modify, or delete published content and reader records.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-4 py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] cursor-pointer"
              >
                Sign Out &amp; Switch Account
              </button>
              <Link
                to="/"
                className="px-4 py-2.5 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722]"
              >
                Return to Journal
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SeoHead
        title="Admin Dashboard | The Blog Journal"
        description="Manage articles, categories, newsletter subscribers, contact inquiries, and SEO indexing."
        canonicalPath="/admin"
      />

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14 space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E6E2DA] dark:border-[#24211D]">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C]">
              Editorial Desk · {user.email}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal">Admin Dashboard</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setEditorForm(
                  createEmptyArticleForm(categories[0]?.slug || 'technology', authors[0].id),
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:bg-[#9A7B2C] dark:hover:bg-[#DEC06B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              New Article
            </button>
            <button
              type="button"
              onClick={() => void refreshAdminData()}
              disabled={loadingAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdmin ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722] text-[#59554E] dark:text-[#A8A297] hover:text-[#0E0E0E] dark:hover:text-[#F5F2EC] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Notice Banner */}
        {notice && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`px-5 py-3 text-xs border flex items-center justify-between gap-4 ${
              notice.type === 'error'
                ? 'border-[#9E2A2B]/40 bg-[#9E2A2B]/5 text-[#9E2A2B] dark:text-[#E88D8D]'
                : 'border-[#9A7B2C]/40 bg-[#9A7B2C]/5 text-[#7D6321] dark:text-[#DEC06B]'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setNotice(null)}
              className="cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Database initialization banner (manual explicit action, never auto-write on mount) */}
        {!isDatabaseInitialized && (
          <div className="border border-[#9A7B2C]/40 bg-white dark:bg-[#141414] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold text-[#9A7B2C] dark:text-[#C9A84C]">
                Database Initialization Ready
              </p>
              <p className="text-sm text-[#4A4640] dark:text-[#C5BFB5] leading-relaxed">
                Your live Firestore database is ready. The storefront currently displays the bundled demo edition until you sync those sample articles into Firestore or publish your first original post.
              </p>
            </div>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncDemo()}
              className="px-5 py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] hover:opacity-90 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              {syncing ? 'Syncing...' : 'Sync Demo Editions to Database'}
            </button>
          </div>
        )}

        {/* Admin Tabs */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="flex flex-wrap gap-2 border-b border-[#E6E2DA] dark:border-[#24211D] pb-4"
        >
          {(
            [
              ['overview', 'Overview'],
              ['articles', `Articles (${stats.totalArticles})`],
              ['categories', `Categories (${stats.categories})`],
              ['newsletter', `Newsletter (${stats.subscribers})`],
              ['messages', `Messages (${stats.messages})`],
              ['seo', 'SEO & Sitemap'],
            ] as [AdminTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                activeTab === id
                  ? 'bg-[#0E0E0E] text-[#FAF9F6] border-[#0E0E0E] dark:bg-[#C9A84C] dark:text-[#0B0B0B] dark:border-[#C9A84C]'
                  : 'border-[#E6E2DA] dark:border-[#2A2722] text-[#59554E] dark:text-[#B3ADA2] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E6E2DA] dark:border-[#24211D]">
              {[
                { label: 'Total Articles', value: stats.totalArticles, sub: `${stats.published} published · ${stats.drafts} drafts` },
                { label: 'Categories', value: stats.categories, sub: 'Active taxonomy nodes' },
                { label: 'Subscribers', value: stats.subscribers, sub: 'Verified Firestore records' },
                { label: 'Inquiries', value: stats.messages, sub: `${stats.unreadMessages} marked new` },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-6 border-r border-b border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] space-y-2"
                >
                  <p className="text-xs text-[#59554E] dark:text-[#A8A297]">{kpi.label}</p>
                  <p className="font-serif text-4xl font-normal tabular-nums">{kpi.value}</p>
                  <p className="text-xs text-[#736D63] dark:text-[#9C968B] tabular-nums">{kpi.sub}</p>
                </div>
              ))}
            </div>

            <div className="border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] p-6 sm:p-8 space-y-4">
              <h2 className="font-serif text-2xl font-normal">Archive Word Count</h2>
              <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
                Total body words currently stored across {stats.totalArticles} articles:{' '}
                <strong className="font-mono text-[#0E0E0E] dark:text-[#F5F2EC] tabular-nums">
                  {stats.totalWords.toLocaleString()}
                </strong>{' '}
                words. All statistics on this dashboard reflect live records only—no synthetic view counts or placeholder reviews are displayed.
              </p>
            </div>
          </div>
        )}

        {/* ARTICLES TAB */}
        {activeTab === 'articles' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#736D63] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={articleQuery}
                  onChange={(e) => setArticleQuery(e.target.value)}
                  placeholder="Filter articles by title, category, or author..."
                  className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                />
              </div>

              <div className="flex items-center gap-2">
                {(['all', 'published', 'draft'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-2 text-xs font-medium border capitalize cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#0E0E0E] text-[#FAF9F6] border-[#0E0E0E] dark:bg-[#C9A84C] dark:text-[#0B0B0B] dark:border-[#C9A84C]'
                        : 'border-[#E6E2DA] dark:border-[#2A2722] text-[#59554E] dark:text-[#A8A297]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6E2DA] dark:border-[#24211D] text-xs text-[#59554E] dark:text-[#A8A297]">
                  <tr>
                    <th className="py-3.5 px-4 font-medium">Title</th>
                    <th className="py-3.5 px-4 font-medium">Category</th>
                    <th className="py-3.5 px-4 font-medium">Status</th>
                    <th className="py-3.5 px-4 font-medium">Date</th>
                    <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2DA] dark:divide-[#24211D]">
                  {filteredAdminArticles.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 px-4 text-center text-sm text-[#59554E] dark:text-[#A8A297]">
                        No articles match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAdminArticles.map((art) => (
                      <tr key={art.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1A1815]">
                        <td className="py-4 px-4">
                          <div className="space-y-0.5 max-w-md">
                            <p className="font-serif text-base leading-snug">{art.title}</p>
                            <p className="text-xs text-[#736D63] dark:text-[#9C968B]">
                              {art.authorName} · {art.readingTimeMinutes} min
                              {art.isFeatured ? ' · Featured' : ''}
                              {art.isTrending ? ' · Trending' : ''}
                              {art.isDemo ? ' · Demo' : ''}
                            </p>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs text-[#59554E] dark:text-[#B3ADA2] whitespace-nowrap">
                          {categories.find((c) => c.slug === art.categorySlug)?.name || art.categorySlug}
                        </td>
                        <td className="py-4 px-4 text-xs whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleQuickStatusToggle(art)}
                            className={`underline underline-offset-4 cursor-pointer ${
                              art.status === 'published'
                                ? 'text-[#2D6A4F] dark:text-[#74C69D]'
                                : 'text-[#9A7B2C] dark:text-[#C9A84C]'
                            }`}
                          >
                            {art.status === 'published' ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td className="py-4 px-4 text-xs text-[#736D63] dark:text-[#9C968B] tabular-nums whitespace-nowrap">
                          {formatEditorialDate(art.publishedAt)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {art.status === 'published' && (
                              <Link
                                to={`/article/${art.slug}`}
                                aria-label={`Preview ${art.title}`}
                                className="p-2 border border-[#E6E2DA] dark:border-[#2A2722] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Link>
                            )}
                            <button
                              type="button"
                              aria-label={`Edit ${art.title}`}
                              onClick={() => setEditorForm(articleToForm(art))}
                              className="p-2 border border-[#E6E2DA] dark:border-[#2A2722] hover:border-[#9A7B2C] dark:hover:border-[#C9A84C] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${art.title}`}
                              onClick={() =>
                                setConfirmDelete({ kind: 'article', id: art.id, label: art.title })
                              }
                              className="p-2 border border-[#E6E2DA] dark:border-[#2A2722] text-[#9E2A2B] dark:text-[#E88D8D] hover:border-[#9E2A2B] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveCategory}
              className="lg:col-span-5 border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] p-6 space-y-4 h-fit"
            >
              <h2 className="font-serif text-2xl font-normal">
                {editingCatId ? 'Edit Category' : 'Add Category'}
              </h2>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block">Name</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (!editingCatId) setCatSlug(toSlug(e.target.value));
                  }}
                  placeholder="e.g. Architecture"
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block">URL Slug</label>
                <input
                  type="text"
                  required
                  value={catSlug}
                  onChange={(e) => setCatSlug(toSlug(e.target.value))}
                  placeholder="architecture"
                  className="w-full px-3.5 py-2 text-sm font-mono bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block">Description</label>
                <textarea
                  required
                  rows={3}
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Concise description used for SEO meta and category headers."
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block">Display Order</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingCatId ? 'Update Category' : 'Create Category'}
                </button>
                {editingCatId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(null);
                      setCatName('');
                      setCatSlug('');
                      setCatDescription('');
                    }}
                    className="px-4 py-2.5 text-xs border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] divide-y divide-[#E6E2DA] dark:divide-[#24211D]">
              {categories.map((cat) => {
                const count = displayedArticles.filter((a) => a.categorySlug === cat.slug).length;
                return (
                  <div key={cat.id} className="p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-serif text-lg">
                        {cat.name}{' '}
                        <span className="font-mono text-xs text-[#736D63] dark:text-[#9C968B]">
                          /{cat.slug}
                        </span>
                      </p>
                      <p className="text-xs text-[#59554E] dark:text-[#A8A297] max-w-xl">
                        {cat.description}
                      </p>
                      <p className="text-xs text-[#9A7B2C] dark:text-[#C9A84C] tabular-nums">
                        Order {cat.sortOrder} · {count} {count === 1 ? 'article' : 'articles'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${cat.name}`}
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatName(cat.name);
                          setCatSlug(cat.slug);
                          setCatDescription(cat.description);
                          setCatOrder(cat.sortOrder);
                        }}
                        className="p-2 border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${cat.name}`}
                        onClick={() =>
                          setConfirmDelete({ kind: 'category', id: cat.id, label: cat.name })
                        }
                        className="p-2 border border-[#E6E2DA] dark:border-[#2A2722] text-[#9E2A2B] dark:text-[#E88D8D] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* NEWSLETTER TAB */}
        {activeTab === 'newsletter' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#59554E] dark:text-[#A8A297] tabular-nums">
                {subscribers.length} real subscriber records stored in Firestore
              </p>
              {subscribers.length > 0 && (
                <button
                  type="button"
                  onClick={exportSubscribersCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722] hover:border-[#9A7B2C] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              )}
            </div>

            <div className="border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6E2DA] dark:border-[#24211D] text-xs text-[#59554E] dark:text-[#A8A297]">
                  <tr>
                    <th className="py-3.5 px-4 font-medium">Email</th>
                    <th className="py-3.5 px-4 font-medium">Source</th>
                    <th className="py-3.5 px-4 font-medium">Date</th>
                    <th className="py-3.5 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2DA] dark:divide-[#24211D]">
                  {subscribers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-4 text-center text-sm text-[#59554E] dark:text-[#A8A297]">
                        No newsletter subscribers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    subscribers.map((sub) => (
                      <tr key={sub.id}>
                        <td className="py-3.5 px-4 font-mono text-xs">{sub.email}</td>
                        <td className="py-3.5 px-4 text-xs capitalize text-[#59554E] dark:text-[#A8A297]">
                          {sub.source}
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums text-[#736D63] dark:text-[#9C968B]">
                          {sub.createdAt ? formatEditorialDate(sub.createdAt) : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            aria-label={`Remove subscriber ${sub.email}`}
                            onClick={() =>
                              setConfirmDelete({ kind: 'subscriber', id: sub.id, label: sub.email })
                            }
                            className="p-2 text-[#9E2A2B] dark:text-[#E88D8D] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] py-12 px-6 text-center text-sm text-[#59554E] dark:text-[#A8A297]">
                No contact inquiries have been submitted yet.
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <p className="font-serif text-xl">{msg.subject}</p>
                        <p className="text-xs text-[#59554E] dark:text-[#A8A297] mt-1">
                          {msg.name} · {msg.email}
                          {msg.createdAt ? ` · ${formatEditorialDate(msg.createdAt)}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Message status for ${msg.subject}`}
                          value={msg.status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as 'new' | 'reviewed' | 'archived';
                            await updateContactMessageStatus(msg.id, nextStatus);
                            setMessages((prev) =>
                              prev.map((m) => (m.id === msg.id ? { ...m, status: nextStatus } : m)),
                            );
                          }}
                          className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                        >
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button
                          type="button"
                          aria-label={`Delete message ${msg.subject}`}
                          onClick={() =>
                            setConfirmDelete({ kind: 'message', id: msg.id, label: msg.subject })
                          }
                          className="p-2 border border-[#E6E2DA] dark:border-[#2A2722] text-[#9E2A2B] dark:text-[#E88D8D] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#2B2824] dark:text-[#DDD8CF] leading-relaxed whitespace-pre-line">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SEO TAB */}
        {activeTab === 'seo' && (
          <div className="space-y-6">
            <div className="border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-normal">Live XML Sitemap Generator</h2>
                  <p className="text-xs text-[#59554E] dark:text-[#A8A297] mt-1">
                    Includes all static pages, {categories.length} category routes, and {stats.published} published essays.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href="/robots.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs border border-[#E6E2DA] dark:border-[#2A2722]"
                  >
                    robots.txt
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={downloadSitemap}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download sitemap.xml
                  </button>
                </div>
              </div>
              <pre className="p-4 text-[11px] font-mono bg-[#FAF9F6] dark:bg-[#0F0E0D] border border-[#E6E2DA] dark:border-[#24211D] overflow-x-auto max-h-80 leading-relaxed">
                {generatedSitemapXml}
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* ARTICLE EDITOR OVERLAY */}
      {editorForm && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            aria-hidden="true"
            onClick={() => setEditorForm(null)}
            className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
          />
          <form
            onSubmit={handleSaveArticle}
            className="relative z-10 w-full max-w-3xl bg-[#FAF9F6] dark:bg-[#0E0E0D] border-l border-[#E6E2DA] dark:border-[#2A2722] h-full flex flex-col"
          >
            <div className="px-6 py-5 border-b border-[#E6E2DA] dark:border-[#24211D] flex items-center justify-between bg-white dark:bg-[#141414]">
              <div>
                <p className="text-xs text-[#9A7B2C] dark:text-[#C9A84C]">
                  {editorForm.isNew ? 'Create Edition' : 'Edit Edition'}
                </p>
                <h2 className="font-serif text-2xl font-normal">
                  {editorForm.isNew ? 'New Blog Article' : editorForm.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close editor"
                onClick={() => setEditorForm(null)}
                className="w-9 h-9 inline-flex items-center justify-center border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium block">Article Title (H1)</label>
                  <input
                    type="text"
                    required
                    value={editorForm.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setEditorForm((prev) =>
                        prev
                          ? {
                              ...prev,
                              title: nextTitle,
                              slug: prev.isNew ? toSlug(nextTitle) : prev.slug,
                            }
                          : prev,
                      );
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">SEO Slug</label>
                  <input
                    type="text"
                    required
                    value={editorForm.slug}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, slug: toSlug(e.target.value) } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">Publication Date</label>
                  <input
                    type="date"
                    required
                    value={editorForm.publishedAt}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, publishedAt: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium block">Subtitle</label>
                  <input
                    type="text"
                    required
                    value={editorForm.subtitle}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, subtitle: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium block">Excerpt (Summary Card)</label>
                  <textarea
                    required
                    rows={2}
                    value={editorForm.excerpt}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, excerpt: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">Category</label>
                  <select
                    value={editorForm.categorySlug}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, categorySlug: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">Author</label>
                  <select
                    value={editorForm.authorId}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, authorId: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  >
                    {authors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} — {a.role}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Featured Image Manager */}
              <div className="border-t border-[#E6E2DA] dark:border-[#24211D] pt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-serif text-lg">Featured Image</h3>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#9A7B2C] text-[#9A7B2C] dark:border-[#C9A84C] dark:text-[#C9A84C] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="sr-only"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  <div className="sm:col-span-5">
                    <EditorialMedia
                      src={editorForm.featuredImage}
                      alt={editorForm.imageAlt || editorForm.title}
                      title={editorForm.title || 'Preview'}
                      categoryLabel={
                        categories.find((c) => c.slug === editorForm.categorySlug)?.name || 'Preview'
                      }
                      plateTheme={editorForm.imagePlateTheme}
                      className="aspect-[4/3] w-full border border-[#E6E2DA] dark:border-[#24211D]"
                    />
                  </div>
                  <div className="sm:col-span-7 space-y-3">
                    <select
                      aria-label="Choose curated editorial image"
                      value=""
                      onChange={(e) => {
                        const found = EDITORIAL_LIBRARY_IMAGES.find((i) => i.url === e.target.value);
                        if (found) {
                          setEditorForm((prev) =>
                            prev ? { ...prev, featuredImage: found.url, imageAlt: found.alt } : prev,
                          );
                        }
                      }}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                    >
                      <option value="">Select from curated library...</option>
                      {EDITORIAL_LIBRARY_IMAGES.map((img) => (
                        <option key={img.url} value={img.url}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editorForm.featuredImage}
                      onChange={(e) =>
                        setEditorForm((prev) =>
                          prev ? { ...prev, featuredImage: e.target.value } : prev,
                        )
                      }
                      placeholder="Image URL, media:... reference, or leave empty for typographic plate"
                      className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                    />
                    <input
                      type="text"
                      required
                      value={editorForm.imageAlt}
                      onChange={(e) =>
                        setEditorForm((prev) =>
                          prev ? { ...prev, imageAlt: e.target.value } : prev,
                        )
                      }
                      placeholder="Descriptive image alt text (SEO & accessibility)"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editorForm.imageCaption}
                        onChange={(e) =>
                          setEditorForm((prev) =>
                            prev ? { ...prev, imageCaption: e.target.value } : prev,
                          )
                        }
                        placeholder="Figure caption (optional)"
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                      />
                      <select
                        aria-label="Typographic plate theme"
                        value={editorForm.imagePlateTheme}
                        onChange={(e) =>
                          setEditorForm((prev) =>
                            prev
                              ? { ...prev, imagePlateTheme: e.target.value as ImagePlateTheme }
                              : prev,
                          )
                        }
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                      >
                        <option value="obsidian">Plate: Obsidian</option>
                        <option value="ivory">Plate: Ivory</option>
                        <option value="bronze">Plate: Bronze</option>
                        <option value="graphite">Plate: Graphite</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Article Sections */}
              <div className="border-t border-[#E6E2DA] dark:border-[#24211D] pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg">Article Content Sections</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setEditorForm((prev) =>
                        prev
                          ? {
                              ...prev,
                              sections: [...prev.sections, emptySectionDraft(prev.sections.length)],
                            }
                          : prev,
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A7B2C] dark:text-[#C9A84C] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Section
                  </button>
                </div>

                {editorForm.sections.map((sec, idx) => (
                  <div
                    key={idx}
                    className="p-4 border border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <select
                        aria-label={`Heading level for section ${idx + 1}`}
                        value={sec.level}
                        onChange={(e) => {
                          const lvl = Number(e.target.value) as 2 | 3;
                          setEditorForm((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sections: prev.sections.map((s, i) =>
                                    i === idx ? { ...s, level: lvl } : s,
                                  ),
                                }
                              : prev,
                          );
                        }}
                        className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                      >
                        <option value={2}>H2</option>
                        <option value={3}>H3</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={sec.heading}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditorForm((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sections: prev.sections.map((s, i) =>
                                    i === idx ? { ...s, heading: val, id: toSlug(val) || `sec-${idx + 1}` } : s,
                                  ),
                                }
                              : prev,
                          );
                        }}
                        placeholder="Section heading"
                        className="flex-1 px-3 py-1.5 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                      />
                      {editorForm.sections.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove section ${idx + 1}`}
                          onClick={() =>
                            setEditorForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    sections: prev.sections.filter((_, i) => i !== idx),
                                  }
                                : prev,
                            )
                          }
                          className="p-1.5 text-[#9E2A2B] dark:text-[#E88D8D] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      required
                      rows={4}
                      value={sec.bodyText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditorForm((prev) =>
                          prev
                            ? {
                                ...prev,
                                sections: prev.sections.map((s, i) =>
                                  i === idx ? { ...s, bodyText: val } : s,
                                ),
                              }
                            : prev,
                        );
                      }}
                      placeholder="Paragraph prose (separate paragraphs with a blank line)..."
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                    />
                    <textarea
                      rows={2}
                      value={sec.bulletsText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditorForm((prev) =>
                          prev
                            ? {
                                ...prev,
                                sections: prev.sections.map((s, i) =>
                                  i === idx ? { ...s, bulletsText: val } : s,
                                ),
                              }
                            : prev,
                        );
                      }}
                      placeholder="Optional key takeaways (one bullet per line)..."
                      className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#191815] border border-[#D8D3C9] dark:border-[#2A2722]"
                    />
                  </div>
                ))}
              </div>

              {/* SEO & Publishing Options */}
              <div className="border-t border-[#E6E2DA] dark:border-[#24211D] pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium block">Editorial Pull Quote (optional)</label>
                  <input
                    type="text"
                    value={editorForm.pullQuote}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, pullQuote: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium block">Keywords / Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={editorForm.tagsText}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, tagsText: e.target.value } : prev,
                      )
                    }
                    placeholder="Publishing, Typography, Editorial Design"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">
                    SEO Meta Title ({editorForm.metaTitle.length}/120)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editorForm.metaTitle}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, metaTitle: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">
                    SEO Meta Description ({editorForm.metaDescription.length}/220)
                  </label>
                  <input
                    type="text"
                    maxLength={220}
                    value={editorForm.metaDescription}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, metaDescription: e.target.value } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">Publishing Status</label>
                  <select
                    value={editorForm.status}
                    onChange={(e) =>
                      setEditorForm((prev) =>
                        prev ? { ...prev, status: e.target.value as 'published' | 'draft' } : prev,
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#141414] border border-[#D8D3C9] dark:border-[#2A2722]"
                  >
                    <option value="draft">Draft (Private)</option>
                    <option value="published">Published (Live)</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-5 pt-5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editorForm.isFeatured}
                      onChange={(e) =>
                        setEditorForm((prev) =>
                          prev ? { ...prev, isFeatured: e.target.checked } : prev,
                        )
                      }
                    />
                    Featured Hero
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editorForm.isTrending}
                      onChange={(e) =>
                        setEditorForm((prev) =>
                          prev ? { ...prev, isTrending: e.target.checked } : prev,
                        )
                      }
                    />
                    Trending
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editorForm.isDemo}
                      onChange={(e) =>
                        setEditorForm((prev) =>
                          prev ? { ...prev, isDemo: e.target.checked } : prev,
                        )
                      }
                    />
                    Mark as Demo
                  </label>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#E6E2DA] dark:border-[#24211D] bg-white dark:bg-[#141414] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditorForm(null)}
                className="px-5 py-2.5 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingArticle || uploadingImage}
                className="px-6 py-2.5 text-xs font-semibold bg-[#0E0E0E] text-[#FAF9F6] dark:bg-[#C9A84C] dark:text-[#0B0B0B] disabled:opacity-60 cursor-pointer"
              >
                {savingArticle ? 'Saving...' : editorForm.status === 'published' ? 'Save & Publish' : 'Save Draft'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INLINE DELETE CONFIRMATION MODAL */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
          <div
            aria-hidden="true"
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-black/55"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm deletion"
            className="relative z-10 w-full max-w-md border border-[#E6E2DA] dark:border-[#2A2722] bg-white dark:bg-[#141414] p-7 space-y-5"
          >
            <h2 className="font-serif text-2xl font-normal">Confirm deletion</h2>
            <p className="text-sm text-[#59554E] dark:text-[#A8A297] leading-relaxed">
              Permanently remove <strong>{confirmDelete.label}</strong>? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-xs font-medium border border-[#E6E2DA] dark:border-[#2A2722] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmedDelete()}
                className="px-4 py-2 text-xs font-semibold bg-[#9E2A2B] text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
