import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!serviceAccountPath) {
  console.error(
    'Missing GOOGLE_APPLICATION_CREDENTIALS environment variable pointing to your Firebase Service Account JSON.'
  );
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(resolve(serviceAccountPath), 'utf8'));
initializeApp({ credential: cert(serviceAccount) });

const db = getFirestore();
const products = JSON.parse(
  readFileSync(resolve(__dirname, 'products.demo.json'), 'utf8')
);

async function seed() {
  const batch = db.batch();

  for (const product of products) {
    const { id, ...fields } = product;
    const ref = db.collection('products').doc(id);
    batch.set(
      ref,
      {
        ...fields,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  console.log(`Seeded ${products.length} demonstration products into Firestore.`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
