# AquaPure

Production-quality e-commerce platform for a water purifier company, built as an npm TypeScript monorepo.

## Architecture
- **`apps/mobile`**: React Native + Expo Android app (Customer & Dealer experiences)
- **`apps/admin`**: React + Vite + Tailwind CSS Admin Dashboard (deployed on Vercel)
- **`packages/shared`**: Shared TypeScript domain types, roles, and constants
- **`firebase/`**: Role-based Firestore security rules, composite indexes, and setup guide
- **`n8n/`**: AI-powered daily Instagram product posting workflow template & docs

## Implementation Sequence
1. Workspace and Firebase setup *(Phase 1 - Complete)*
2. Admin authentication and role-based access
3. Mobile customer authentication and product catalog
4. Cart and order placement
5. Real-time mobile, admin, and Firestore synchronization
6. Dealer approval and wholesale pricing
7. Razorpay Test Mode payment integration
8. Remaining integrations and n8n AI Instagram automation

## Quick Start
```bash
npm install
npm run build:shared
npm run typecheck
```

See [`firebase/README.md`](./firebase/README.md) to configure Firebase credentials and deploy security rules.
