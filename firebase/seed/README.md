# Seeding Demonstration Products (Admin-Only)

`products.demo.json` contains **52 demonstration water purifier and accessory records** for development and UI testing.

> **Important:** `firestore.rules` restricts `products` writes to admins only. Never weaken rules to let customers write products. Use a Firebase **Service Account** with `firebase-admin` (or seed from the Admin Dashboard once built).

## How to Run the Admin Seed Script

1. In **Firebase Console (`aquapure-29984`) → Project Settings → Service accounts**, click **Generate new private key** and save the JSON file outside the repository (never commit it).
2. Install `firebase-admin` temporarily or in a local tools folder:
   ```powershell
   npm install --no-save firebase-admin
   ```
3. Run the seed script with `GOOGLE_APPLICATION_CREDENTIALS`:
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
   node firebase/seed/seedProducts.mjs
   ```
4. Verify in **Firebase Console → Firestore Database → `products`** that 52 documents are created with `isActive: true`.

---

## Uploading Product Images to Firebase Storage (Admin-Only)

All 52 demonstration products currently have `imageUrl: ""` and display category fallback visuals in the mobile app until real product photos are uploaded.

1. Enable **Firebase Storage** in **Firebase Console (`aquapure-29984`) → Build → Storage** *(note: Firebase Storage on newer projects may require the Blaze plan)*.
2. Place your licensed product photos inside `firebase/seed/images/` named after each product's Firestore document ID (for example: `aqp-ro-01.jpg`, `aqp-uv-01.png`, `aqp-disp-01.webp`).
3. Run the admin-only upload script:
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
   node firebase/seed/uploadProductImages.mjs
   ```
   This uploads each image to `products/<productId>/` in Firebase Storage, obtains its HTTPS download URL, and updates `products/<productId>.imageUrl` in Firestore.

