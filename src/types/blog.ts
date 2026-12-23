export type ArticleStatus = 'published' | 'draft';
export type ImagePlateTheme = 'obsidian' | 'ivory' | 'bronze' | 'graphite';

export interface ArticleSection {
  id: string;
  heading: string;
  level: 2 | 3;
  paragraphs: string[];
  bullets?: string[];
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface AuthorProfile {
  id: string;
  name: string;
  role: string;
  location: string;
  initials: string;
  bio: string;
  focusAreas: string[];
}

export interface ArticleRecord {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  categorySlug: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  publishedAt: string; // ISO date string YYYY-MM-DD
  readingTimeMinutes: number;
  featuredImage: string; // URL, /src/assets/images/..., media:<id>, or empty string for editorial plate
  imageAlt: string;
  imageCaption: string;
  imagePlateTheme: ImagePlateTheme;
  tags: string[];
  sections: ArticleSection[];
  pullQuote: string;
  status: ArticleStatus;
  isFeatured: boolean;
  isTrending: boolean;
  isDemo: boolean;
  metaTitle: string;
  metaDescription: string;
  ownerId: string;
}

export interface NewsletterSubscriberRecord {
  id: string;
  email: string;
  source: 'homepage' | 'article' | 'footer';
  createdAt?: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAt?: string;
}

export interface BookmarkEntry {
  articleId: string;
  articleSlug: string;
  title: string;
  categorySlug: string;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'b63083408@gmail.com';
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}

export function estimateReadingTime(sections: ArticleSection[]): number {
  const words = sections.reduce((total, section) => {
    const pWords = section.paragraphs.join(' ').trim().split(/\s+/).filter(Boolean).length;
    const bWords = (section.bullets ?? []).join(' ').trim().split(/\s+/).filter(Boolean).length;
    return total + pWords + bWords + section.heading.split(/\s+/).filter(Boolean).length;
  }, 0);
  return Math.max(1, Math.min(120, Math.round(words / 200)));
}

export function countArticleWords(sections: ArticleSection[]): number {
  return sections.reduce((total, section) => {
    const pWords = section.paragraphs.join(' ').trim().split(/\s+/).filter(Boolean).length;
    const bWords = (section.bullets ?? []).join(' ').trim().split(/\s+/).filter(Boolean).length;
    return total + pWords + bWords;
  }, 0);
}

export function formatEditorialDate(isoDate: string): string {
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00Z` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}
