import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

const __dirname = dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = resolve(__dirname, 'images');
const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!serviceAccountPath) {
  console.error(
    'Missing GOOGLE_APPLICATION_CREDENTIALS pointing to your Firebase Service Account JSON.'
  );
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(resolve(serviceAccountPath), 'utf8'));
const storageBucket =
  process.env.FIREBASE_STORAGE_BUCKET || `${serviceAccount.project_id}.firebasestorage.app`;

initializeApp({
  credential: cert(serviceAccount),
  storageBucket,
});

const db = getFirestore();
const bucket = getStorage().bucket();

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function buildFirebaseDownloadUrl(bucketName, objectPath, downloadToken) {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(
    objectPath
  )}?alt=media&token=${downloadToken}`;
}

async function uploadImages() {
  if (!existsSync(IMAGES_DIR)) {
    console.error(
      `Images directory not found: ${IMAGES_DIR}\nCreate it and add files named <productId>.jpg or <productId>.png (e.g. aqp-ro-01.jpg).`
    );
    process.exit(1);
  }

  const files = readdirSync(IMAGES_DIR).filter((file) =>
    ALLOWED_EXTS.has(extname(file).toLowerCase())
  );

  if (files.length === 0) {
    console.log('No .png, .jpg, .jpeg, or .webp files found in firebase/seed/images/.');
    return;
  }

  let updatedCount = 0;

  for (const file of files) {
    const ext = extname(file).toLowerCase();
    const productId = basename(file, extname(file));
    const localPath = resolve(IMAGES_DIR, file);
    const destination = `products/${productId}/${file}`;

    const productRef = db.collection('products').doc(productId);
    const productSnap = await productRef.get();

    if (!productSnap.exists) {
      console.warn(`Skipping ${file}: no Firestore document found at products/${productId}`);
      continue;
    }

    const downloadToken = randomUUID();

    await bucket.upload(localPath, {
      destination,
      metadata: {
        contentType: MIME_TYPES[ext],
        cacheControl: 'public, max-age=31536000',
        metadata: {
          firebaseStorageDownloadTokens: downloadToken,
        },
      },
    });

    const imageUrl = buildFirebaseDownloadUrl(bucket.name, destination, downloadToken);

    await productRef.update({
      imageUrl,
      updatedAt: FieldValue.serverTimestamp(),
    });

    updatedCount += 1;
    console.log(`Uploaded ${file} -> products/${productId}.imageUrl`);
  }

  console.log(`Done. Updated ${updatedCount} product imageUrl field(s).`);
}

uploadImages().catch((err) => {
  console.error('Image upload failed:', err);
  process.exit(1);
});
