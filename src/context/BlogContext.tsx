import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { INITIAL_ARTICLES, INITIAL_AUTHORS, INITIAL_CATEGORIES } from '../data/seedContent';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  EMAIL_PATTERN,
  type ArticleRecord,
  type AuthorProfile,
  type BookmarkEntry,
  type CategoryRecord,
  type ContactMessageRecord,
  type NewsletterSubscriberRecord,
} from '../types/blog';

export type ThemeMode = 'light' | 'dark';

interface BlogContextValue {
  // Theme
  theme: ThemeMode;
  toggleTheme: () => void;

  // Auth
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminCheckComplete: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;

  // Public content
  loadingPublic: boolean;
  isDatabaseInitialized: boolean;
  publicError: string | null;
  articles: ArticleRecord[];
  categories: CategoryRecord[];
  authors: AuthorProfile[];
  refreshPublicContent: () => Promise<void>;

  // Bookmarks
  bookmarks: BookmarkEntry[];
  isBookmarked: (articleId: string) => boolean;
  toggleBookmark: (article: ArticleRecord) => Promise<void>;
  bookmarksDrawerOpen: boolean;
  setBookmarksDrawerOpen: (open: boolean) => void;

  // Cookie notice
  cookiePreference: 'accepted' | 'essential' | null;
  setCookiePreference: (pref: 'accepted' | 'essential') => void;
  resetCookiePreference: () => void;

  // Public submissions
  subscribeNewsletter: (email: string, source: 'homepage' | 'article' | 'footer') => Promise<void>;
  submitContactMessage: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<void>;

  // Admin operations
  syncDemoToFirestore: () => Promise<void>;
  loadAdminArticles: () => Promise<ArticleRecord[]>;
  saveArticle: (article: Omit<ArticleRecord, 'ownerId'> & { ownerId?: string }, isNew: boolean) => Promise<void>;
  deleteArticle: (articleId: string) => Promise<void>;
  saveCategory: (category: CategoryRecord, isNew: boolean) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  loadSubscribers: () => Promise<NewsletterSubscriberRecord[]>;
  deleteSubscriber: (subscriberId: string) => Promise<void>;
  loadContactMessages: () => Promise<ContactMessageRecord[]>;
  updateContactMessageStatus: (
    messageId: string,
    status: 'new' | 'reviewed' | 'archived',
  ) => Promise<void>;
  deleteContactMessage: (messageId: string) => Promise<void>;
}

const BlogContext = createContext<BlogContextValue | null>(null);

const BOOKMARKS_STORAGE_KEY = 'tbj_bookmarks_v1';
const THEME_STORAGE_KEY = 'tbj_theme';
const COOKIE_STORAGE_KEY = 'tbj_cookie_pref_v1';

function parseDocToArticle(id: string, data: Record<string, unknown>): ArticleRecord {
  return {
    id,
    title: String(data.title || ''),
    slug: String(data.slug || id),
    subtitle: String(data.subtitle || ''),
    excerpt: String(data.excerpt || ''),
    categorySlug: String(data.categorySlug || 'technology'),
    authorId: String(data.authorId || 'claire-bennett'),
    authorName: String(data.authorName || 'Claire Bennett'),
    authorRole: String(data.authorRole || 'Editor-in-Chief'),
    publishedAt: String(data.publishedAt || '2026-12-01'),
    readingTimeMinutes: Number(data.readingTimeMinutes || 4),
    featuredImage: String(data.featuredImage || ''),
    imageAlt: String(data.imageAlt || ''),
    imageCaption: String(data.imageCaption || ''),
    imagePlateTheme: (data.imagePlateTheme as ArticleRecord['imagePlateTheme']) || 'obsidian',
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    sections: Array.isArray(data.sections) ? (data.sections as ArticleRecord['sections']) : [],
    pullQuote: String(data.pullQuote || ''),
    status: data.status === 'draft' ? 'draft' : 'published',
    isFeatured: Boolean(data.isFeatured),
    isTrending: Boolean(data.isTrending),
    isDemo: Boolean(data.isDemo),
    metaTitle: String(data.metaTitle || ''),
    metaDescription: String(data.metaDescription || ''),
    ownerId: String(data.ownerId || ''),
  };
}

function parseDocToCategory(id: string, data: Record<string, unknown>): CategoryRecord {
  return {
    id,
    name: String(data.name || ''),
    slug: String(data.slug || id),
    description: String(data.description || ''),
    sortOrder: Number(data.sortOrder ?? 100),
  };
}

function loadLocalBookmarks(): BookmarkEntry[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatTimestamp(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return undefined;
}

export function BlogProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckComplete, setAdminCheckComplete] = useState(false);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [isDatabaseInitialized, setIsDatabaseInitialized] = useState(false);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [articles, setArticles] = useState<ArticleRecord[]>(INITIAL_ARTICLES);
  const [categories, setCategories] = useState<CategoryRecord[]>(INITIAL_CATEGORIES);

  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(() => loadLocalBookmarks());
  const [bookmarksDrawerOpen, setBookmarksDrawerOpen] = useState(false);

  const [cookiePreference, setCookiePreferenceState] = useState<'accepted' | 'essential' | null>(() => {
    try {
      const saved = localStorage.getItem(COOKIE_STORAGE_KEY);
      return saved === 'accepted' || saved === 'essential' ? saved : null;
    } catch {
      return null;
    }
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors in private mode
      }
      return next;
    });
  }, []);

  const setCookiePreference = useCallback((pref: 'accepted' | 'essential') => {
    setCookiePreferenceState(pref);
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, pref);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resetCookiePreference = useCallback(() => {
    setCookiePreferenceState(null);
    try {
      localStorage.removeItem(COOKIE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Auth listener & admin check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAdminCheckComplete(false);

      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckComplete(true);
        return;
      }

      if (nextUser.emailVerified && nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAdminCheckComplete(true);
        return;
      }

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAdminCheckComplete(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAdminCheckComplete(true);
      }
    });
    return unsubscribe;
  }, []);

  // Sync private bookmarks for signed-in verified users
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    let active = true;
    const path = `users/${user.uid}/bookmarks`;
    getDocs(query(collection(db, path), limit(100)))
      .then((snap) => {
        if (!active) return;
        const remoteEntries: BookmarkEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            articleId: String(data.articleId || d.id),
            articleSlug: String(data.articleSlug || ''),
            title: String(data.title || ''),
            categorySlug: String(data.categorySlug || ''),
          };
        });
        if (remoteEntries.length > 0) {
          setBookmarks(remoteEntries);
          try {
            localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(remoteEntries));
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {
        // Keep local bookmarks gracefully on transient error
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Public content loader (reads sentinel first so empty DB shows curated demo catalog cleanly without auto-writes)
  const refreshPublicContent = useCallback(async () => {
    setLoadingPublic(true);
    setPublicError(null);
    try {
      const seedSnap = await getDoc(doc(db, 'settings', 'seed_status'));
      const initialized = seedSnap.exists() && Boolean(seedSnap.data()?.initialized);
      setIsDatabaseInitialized(initialized);

      if (!initialized) {
        setCategories(INITIAL_CATEGORIES);
        setArticles(INITIAL_ARTICLES);
        return;
      }

      const [catSnap, artSnap] = await Promise.all([
        getDocs(query(collection(db, 'categories'), where('sortOrder', '>=', 0), limit(50))),
        getDocs(query(collection(db, 'articles'), where('status', '==', 'published'), limit(100))),
      ]);

      const fetchedCategories = catSnap.docs
        .map((d) => parseDocToCategory(d.id, d.data()))
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const fetchedArticles = artSnap.docs
        .map((d) => parseDocToArticle(d.id, d.data()))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

      setCategories(fetchedCategories);
      setArticles(fetchedArticles);
    } catch (error) {
      // Fallback cleanly to demo edition if offline or before rules deploy
      setPublicError(error instanceof Error ? error.message : 'Unable to reach publishing database.');
      setCategories(INITIAL_CATEGORIES);
      setArticles(INITIAL_ARTICLES);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicContent();
  }, [refreshPublicContent]);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const isBookmarked = useCallback(
    (articleId: string) => bookmarks.some((b) => b.articleId === articleId),
    [bookmarks],
  );

  const toggleBookmark = useCallback(
    async (article: ArticleRecord) => {
      const exists = bookmarks.some((b) => b.articleId === article.id);
      const next = exists
        ? bookmarks.filter((b) => b.articleId !== article.id)
        : [
            {
              articleId: article.id,
              articleSlug: article.slug,
              title: article.title,
              categorySlug: article.categorySlug,
            },
            ...bookmarks,
          ];

      setBookmarks(next);
      try {
        localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/bookmarks/${article.id}`;
        try {
          if (exists) {
            await deleteDoc(doc(db, 'users', user.uid, 'bookmarks', article.id));
          } else {
            await setDoc(doc(db, 'users', user.uid, 'bookmarks', article.id), {
              articleId: article.id,
              articleSlug: article.slug,
              title: article.title.slice(0, 160),
              categorySlug: article.categorySlug.slice(0, 64),
              createdAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, exists ? OperationType.DELETE : OperationType.CREATE, path);
        }
      }
    },
    [bookmarks, user],
  );

  const subscribeNewsletter = useCallback(
    async (emailInput: string, source: 'homepage' | 'article' | 'footer') => {
      const email = emailInput.trim().toLowerCase();
      if (!EMAIL_PATTERN.test(email) || email.length > 200) {
        throw new Error('Please enter a valid email address.');
      }
      const subId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const path = `newsletter_subscribers/${subId}`;
      try {
        await setDoc(doc(db, 'newsletter_subscribers', subId), {
          email,
          source,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  const submitContactMessage = useCallback(
    async (payload: { name: string; email: string; subject: string; message: string }) => {
      const name = payload.name.trim().slice(0, 120);
      const email = payload.email.trim().toLowerCase().slice(0, 200);
      const subject = payload.subject.trim().slice(0, 160);
      const message = payload.message.trim().slice(0, 4000);

      if (name.length < 2) throw new Error('Please provide your full name.');
      if (!EMAIL_PATTERN.test(email)) throw new Error('Please provide a valid email address.');
      if (subject.length < 3) throw new Error('Please add a brief subject line.');
      if (message.length < 10) throw new Error('Please enter at least 10 characters in your message.');

      const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const path = `contact_messages/${msgId}`;
      try {
        await setDoc(doc(db, 'contact_messages', msgId), {
          name,
          email,
          subject,
          message,
          status: 'new',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [],
  );

  // Admin: Explicit one-time initialization of demo editions into Firestore
  const syncDemoToFirestore = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !isAdmin) {
      throw new Error('Administrator authorization required.');
    }

    try {
      const catBatch = writeBatch(db);
      for (const cat of INITIAL_CATEGORIES) {
        catBatch.set(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          sortOrder: cat.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await catBatch.commit();

      const artBatch = writeBatch(db);
      for (const art of INITIAL_ARTICLES) {
        artBatch.set(doc(db, 'articles', art.id), {
          title: art.title,
          slug: art.slug,
          subtitle: art.subtitle,
          excerpt: art.excerpt,
          categorySlug: art.categorySlug,
          authorId: art.authorId,
          authorName: art.authorName,
          authorRole: art.authorRole,
          publishedAt: art.publishedAt,
          readingTimeMinutes: art.readingTimeMinutes,
          featuredImage: art.featuredImage,
          imageAlt: art.imageAlt,
          imageCaption: art.imageCaption,
          imagePlateTheme: art.imagePlateTheme,
          tags: art.tags.slice(0, 12),
          sections: art.sections.slice(0, 20),
          pullQuote: art.pullQuote,
          status: art.status,
          isFeatured: art.isFeatured,
          isTrending: art.isTrending,
          isDemo: true,
          metaTitle: art.metaTitle.slice(0, 120),
          metaDescription: art.metaDescription.slice(0, 220),
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      artBatch.set(doc(db, 'settings', 'seed_status'), {
        initialized: true,
        note: 'Demo editorial catalog synced by administrator.',
        updatedAt: serverTimestamp(),
      });
      await artBatch.commit();

      await refreshPublicContent();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'articles');
    }
  }, [isAdmin, refreshPublicContent]);

  const loadAdminArticles = useCallback(async (): Promise<ArticleRecord[]> => {
    const path = 'articles';
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      return snap.docs
        .map((d) => parseDocToArticle(d.id, d.data()))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const saveArticle = useCallback(
    async (article: Omit<ArticleRecord, 'ownerId'> & { ownerId?: string }, isNew: boolean) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !isAdmin) throw new Error('Administrator authorization required.');

      const path = `articles/${article.id}`;
      try {
        // Ensure database sentinel flips to initialized once admin publishes live content
        if (!isDatabaseInitialized) {
          await setDoc(doc(db, 'settings', 'seed_status'), {
            initialized: true,
            note: 'Publishing database initialized by administrator.',
            updatedAt: serverTimestamp(),
          });
        }

        const basePayload = {
          title: article.title.trim().slice(0, 160),
          slug: article.slug.trim().slice(0, 160),
          subtitle: article.subtitle.trim().slice(0, 280),
          excerpt: article.excerpt.trim().slice(0, 420),
          categorySlug: article.categorySlug.trim().slice(0, 64),
          authorId: article.authorId.trim().slice(0, 64),
          authorName: article.authorName.trim().slice(0, 100),
          authorRole: article.authorRole.trim().slice(0, 100),
          publishedAt: article.publishedAt.trim().slice(0, 40),
          readingTimeMinutes: Math.max(1, Math.min(120, Math.round(article.readingTimeMinutes))),
          featuredImage: article.featuredImage.trim().slice(0, 500),
          imageAlt: article.imageAlt.trim().slice(0, 240),
          imageCaption: article.imageCaption.trim().slice(0, 240),
          imagePlateTheme: article.imagePlateTheme,
          tags: article.tags.slice(0, 12).map((t) => t.trim()).filter(Boolean),
          sections: article.sections.slice(0, 20),
          pullQuote: article.pullQuote.trim().slice(0, 400),
          status: article.status,
          isFeatured: Boolean(article.isFeatured),
          isTrending: Boolean(article.isTrending),
          isDemo: Boolean(article.isDemo),
          metaTitle: article.metaTitle.trim().slice(0, 120),
          metaDescription: article.metaDescription.trim().slice(0, 220),
          updatedAt: serverTimestamp(),
        };

        if (isNew) {
          await setDoc(doc(db, 'articles', article.id), {
            ...basePayload,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'articles', article.id), basePayload);
        }

        await refreshPublicContent();
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
      }
    },
    [isAdmin, isDatabaseInitialized, refreshPublicContent],
  );

  const deleteArticle = useCallback(
    async (articleId: string) => {
      const path = `articles/${articleId}`;
      try {
        await deleteDoc(doc(db, 'articles', articleId));
        await refreshPublicContent();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [refreshPublicContent],
  );

  const saveCategory = useCallback(
    async (category: CategoryRecord, isNew: boolean) => {
      const path = `categories/${category.id}`;
      try {
        if (!isDatabaseInitialized) {
          await setDoc(doc(db, 'settings', 'seed_status'), {
            initialized: true,
            note: 'Publishing database initialized by administrator.',
            updatedAt: serverTimestamp(),
          });
        }
        const payload = {
          name: category.name.trim().slice(0, 60),
          slug: category.slug.trim().slice(0, 64),
          description: category.description.trim().slice(0, 280),
          sortOrder: Math.max(0, Math.min(999, Math.round(category.sortOrder))),
          updatedAt: serverTimestamp(),
        };
        if (isNew) {
          await setDoc(doc(db, 'categories', category.id), {
            ...payload,
            createdAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'categories', category.id), payload);
        }
        await refreshPublicContent();
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
      }
    },
    [isDatabaseInitialized, refreshPublicContent],
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      const path = `categories/${categoryId}`;
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
        await refreshPublicContent();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [refreshPublicContent],
  );

  const loadSubscribers = useCallback(async (): Promise<NewsletterSubscriberRecord[]> => {
    const path = 'newsletter_subscribers';
    try {
      const snap = await getDocs(query(collection(db, path), limit(250)));
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            email: String(data.email || ''),
            source: (data.source as NewsletterSubscriberRecord['source']) || 'homepage',
            createdAt: formatTimestamp(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const deleteSubscriber = useCallback(async (subscriberId: string) => {
    const path = `newsletter_subscribers/${subscriberId}`;
    try {
      await deleteDoc(doc(db, 'newsletter_subscribers', subscriberId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const loadContactMessages = useCallback(async (): Promise<ContactMessageRecord[]> => {
    const path = 'contact_messages';
    try {
      const snap = await getDocs(query(collection(db, path), limit(250)));
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            email: String(data.email || ''),
            subject: String(data.subject || ''),
            message: String(data.message || ''),
            status: (data.status as ContactMessageRecord['status']) || 'new',
            createdAt: formatTimestamp(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const updateContactMessageStatus = useCallback(
    async (messageId: string, status: 'new' | 'reviewed' | 'archived') => {
      const path = `contact_messages/${messageId}`;
      try {
        await updateDoc(doc(db, 'contact_messages', messageId), { status });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [],
  );

  const deleteContactMessage = useCallback(async (messageId: string) => {
    const path = `contact_messages/${messageId}`;
    try {
      await deleteDoc(doc(db, 'contact_messages', messageId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const value = useMemo<BlogContextValue>(
    () => ({
      theme,
      toggleTheme,
      authReady,
      user,
      isAdmin,
      adminCheckComplete,
      signInWithGoogle,
      signOutUser,
      loadingPublic,
      isDatabaseInitialized,
      publicError,
      articles,
      categories,
      authors: INITIAL_AUTHORS,
      refreshPublicContent,
      bookmarks,
      isBookmarked,
      toggleBookmark,
      bookmarksDrawerOpen,
      setBookmarksDrawerOpen,
      cookiePreference,
      setCookiePreference,
      resetCookiePreference,
      subscribeNewsletter,
      submitContactMessage,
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
    }),
    [
      theme,
      toggleTheme,
      authReady,
      user,
      isAdmin,
      adminCheckComplete,
      signInWithGoogle,
      signOutUser,
      loadingPublic,
      isDatabaseInitialized,
      publicError,
      articles,
      categories,
      bookmarks,
      isBookmarked,
      toggleBookmark,
      bookmarksDrawerOpen,
      cookiePreference,
      setCookiePreference,
      resetCookiePreference,
      subscribeNewsletter,
      submitContactMessage,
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
    ],
  );

  return <BlogContext.Provider value={value}>{children}</BlogContext.Provider>;
}

export function useBlog(): BlogContextValue {
  const ctx = useContext(BlogContext);
  if (!ctx) throw new Error('useBlog must be used inside BlogProvider');
  return ctx;
}
