import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const MAX_DATA_URL_LENGTH = 420000;
const mediaMemoryCache = new Map<string, string>();

export function isMediaReference(src: string): boolean {
  return src.startsWith('media:');
}

export function getMediaId(src: string): string {
  return src.replace(/^media:/, '').trim();
}

export async function resolveMediaUrl(src: string): Promise<string> {
  if (!isMediaReference(src)) return src;
  const mediaId = getMediaId(src);
  if (!mediaId) return '';
  const cached = mediaMemoryCache.get(mediaId);
  if (cached) return cached;

  const path = `media/${mediaId}`;
  try {
    const snap = await getDoc(doc(db, 'media', mediaId));
    if (snap.exists()) {
      const dataUrl = String(snap.data().dataUrl || '');
      if (dataUrl) {
        mediaMemoryCache.set(mediaId, dataUrl);
      }
      return dataUrl;
    }
    return '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function compressImageFile(file: File): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' }> {
  const imageBitmap = await createImageBitmap(file);
  const maxWidth = 1200;
  const scale = imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const width = Math.max(1, Math.round(imageBitmap.width * scale));
  const height = Math.max(1, Math.round(imageBitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize image processor.');
  }
  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close();

  const qualities = [0.82, 0.72, 0.62, 0.5];
  for (const quality of qualities) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
      return { dataUrl, mimeType: 'image/jpeg' };
    }
  }

  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = Math.max(1, Math.round(width * 0.65));
  smallCanvas.height = Math.max(1, Math.round(height * 0.65));
  const smallCtx = smallCanvas.getContext('2d');
  if (!smallCtx) {
    throw new Error('Unable to compress image.');
  }
  smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
  const finalDataUrl = smallCanvas.toDataURL('image/jpeg', 0.68);
  if (finalDataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Selected image is too complex to store. Please choose a smaller photo or enter an image URL.');
  }
  return { dataUrl: finalDataUrl, mimeType: 'image/jpeg' };
}

export async function uploadEditorialImage(file: File): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in as an administrator before uploading images.');
  }

  const { dataUrl, mimeType } = await compressImageFile(file);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120) || 'editorial-image.jpg';
  const mediaId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `media/${mediaId}`;

  try {
    await setDoc(doc(db, 'media', mediaId), {
      dataUrl,
      mimeType,
      fileName: safeName,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    mediaMemoryCache.set(mediaId, dataUrl);
    return `media:${mediaId}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
