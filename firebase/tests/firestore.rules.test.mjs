import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  deleteDoc,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rules = readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8');

const testEnv = await initializeTestEnvironment({
  projectId: 'aquapure-rules-test',
  firestore: { rules },
});

async function seedBaseData() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'cust-1'), {
      uid: 'cust-1',
      email: 'cust1@example.com',
      role: 'customer',
      dealerStatus: null,
    });
    await setDoc(doc(db, 'users', 'cust-2'), {
      uid: 'cust-2',
      email: 'cust2@example.com',
      role: 'customer',
      dealerStatus: null,
    });
    await setDoc(doc(db, 'users', 'admin-1'), {
      uid: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
      dealerStatus: null,
    });
    await setDoc(doc(db, 'users', 'dealer-approved'), {
      uid: 'dealer-approved',
      email: 'dealer.approved@example.com',
      role: 'dealer',
      dealerStatus: 'approved',
    });
    await setDoc(doc(db, 'users', 'dealer-pending'), {
      uid: 'dealer-pending',
      email: 'dealer.pending@example.com',
      role: 'dealer',
      dealerStatus: 'pending',
    });
    await setDoc(doc(db, 'products', 'prod-active'), {
      name: 'AquaPure RO 8L',
      price: 12999,
      stock: 10,
      isActive: true,
    });
    await setDoc(doc(db, 'products', 'prod-2'), {
      name: 'AquaPure UV 7L',
      price: 7499,
      stock: 10,
      isActive: true,
    });
    await setDoc(doc(db, 'products', 'prod-3'), {
      name: 'AquaPure UF 18L',
      price: 3299,
      stock: 10,
      isActive: true,
    });
    await setDoc(doc(db, 'products', 'prod-4'), {
      name: 'AquaPure TDS Meter',
      price: 499,
      stock: 10,
      isActive: true,
    });
    await setDoc(doc(db, 'dealerPricing', 'prod-active'), {
      productId: 'prod-active',
      dealerPrice: 9999,
      minOrderQty: 5,
    });
    await setDoc(doc(db, 'products', 'prod-inactive'), {
      name: 'Inactive RO',
      price: 9999,
      stock: 5,
      isActive: false,
    });
  });
}

function validOrderPayload(uid, overrides = {}) {
  return {
    orderNumber: 'AQP-20261217-TEST01',
    userId: uid,
    userRole: 'customer',
    customerSnapshot: {
      name: 'Aarav Sharma',
      phone: '9876543210',
      address: { line1: '12 MG Road', city: 'Bengaluru', state: 'KA', pincode: '560001' },
    },
    items: [
      {
        productId: 'prod-active',
        name: 'AquaPure RO 8L',
        unitPrice: 12999,
        qty: 2,
        subtotal: 25998,
      },
    ],
    totalAmount: 25998,
    status: 'pending',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

try {
  await testEnv.clearFirestore();
  await seedBaseData();

  const cust1Db = testEnv.authenticatedContext('cust-1').firestore();
  const cust2Db = testEnv.authenticatedContext('cust-2').firestore();
  const adminDb = testEnv.authenticatedContext('admin-1').firestore();
  const dealerApprovedDb = testEnv.authenticatedContext('dealer-approved').firestore();
  const dealerPendingDb = testEnv.authenticatedContext('dealer-pending').firestore();
  const unauthDb = testEnv.unauthenticatedContext().firestore();

  // 1. Valid order + matching stock decrement in atomic transaction
  console.log('Test 1: Valid order + matching stock decrement');
  await assertSucceeds(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-valid-1');
      await tx.get(prodRef);
      tx.update(prodRef, {
        stock: 8,
        lastOrderId: 'order-valid-1',
        updatedAt: serverTimestamp(),
      });
      tx.set(orderRef, validOrderPayload('cust-1'));
    })
  );

  // 2. Standalone stock decrement denied
  console.log('Test 2: Standalone stock decrement denied');
  await assertFails(
    updateDoc(doc(cust1Db, 'products', 'prod-active'), {
      stock: 0,
      lastOrderId: 'order-valid-1',
      updatedAt: serverTimestamp(),
    })
  );

  // 3. Fabricated unit price denied
  console.log('Test 3: Fabricated unit price denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-bad-price');
      tx.update(prodRef, {
        stock: 7,
        lastOrderId: 'order-bad-price',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            {
              productId: 'prod-active',
              name: 'AquaPure RO 8L',
              unitPrice: 1,
              qty: 1,
              subtotal: 1,
            },
          ],
          totalAmount: 1,
        })
      );
    })
  );

  // 4. Fabricated subtotal denied
  console.log('Test 4: Fabricated subtotal denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-bad-sub');
      tx.update(prodRef, {
        stock: 7,
        lastOrderId: 'order-bad-sub',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            {
              productId: 'prod-active',
              name: 'AquaPure RO 8L',
              unitPrice: 12999,
              qty: 1,
              subtotal: 1,
            },
          ],
          totalAmount: 1,
        })
      );
    })
  );

  // 5. Fabricated total denied
  console.log('Test 5: Fabricated total denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-bad-total');
      tx.update(prodRef, {
        stock: 7,
        lastOrderId: 'order-bad-total',
        updatedAt: serverTimestamp(),
      });
      tx.set(orderRef, validOrderPayload('cust-1', { totalAmount: 100 }));
    })
  );

  // 6. Stock decrement with no order denied
  console.log('Test 6: Stock decrement with no order denied');
  await assertFails(
    updateDoc(doc(cust1Db, 'products', 'prod-active'), {
      stock: 5,
      lastOrderId: 'non-existent-order',
      updatedAt: serverTimestamp(),
    })
  );

  // 7. Order with no stock update denied
  console.log('Test 7: Order with no stock update denied');
  await assertFails(
    setDoc(doc(cust1Db, 'orders', 'order-no-stock-upd'), validOrderPayload('cust-1'))
  );

  // 8. Duplicate productIds in order denied
  console.log('Test 8: Duplicate productIds in order denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-dup');
      tx.update(prodRef, {
        stock: 6,
        lastOrderId: 'order-dup',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            {
              productId: 'prod-active',
              name: 'AquaPure RO 8L',
              unitPrice: 12999,
              qty: 1,
              subtotal: 12999,
            },
            {
              productId: 'prod-active',
              name: 'AquaPure RO 8L',
              unitPrice: 12999,
              qty: 1,
              subtotal: 12999,
            },
          ],
          totalAmount: 25998,
        })
      );
    })
  );

  // 9. Insufficient stock (negative post-stock) denied
  console.log('Test 9: Insufficient stock denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-over-stock');
      tx.update(prodRef, {
        stock: -2,
        lastOrderId: 'order-over-stock',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            {
              productId: 'prod-active',
              name: 'AquaPure RO 8L',
              unitPrice: 12999,
              qty: 10,
              subtotal: 129990,
            },
          ],
          totalAmount: 129990,
        })
      );
    })
  );

  // 10. Inactive product denied
  console.log('Test 10: Inactive product denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-inactive');
      const orderRef = doc(cust1Db, 'orders', 'order-inactive');
      tx.update(prodRef, {
        stock: 4,
        lastOrderId: 'order-inactive',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            {
              productId: 'prod-inactive',
              name: 'Inactive RO',
              unitPrice: 9999,
              qty: 1,
              subtotal: 9999,
            },
          ],
          totalAmount: 9999,
        })
      );
    })
  );

  // 11. Customer cannot update another user's order
  console.log('Test 11: Customer cannot update another user order');
  await assertFails(
    updateDoc(doc(cust2Db, 'orders', 'order-valid-1'), { status: 'confirmed' })
  );

  // 12. Customer cannot change paymentStatus or role
  console.log('Test 12: Customer cannot change paymentStatus or role');
  await assertFails(
    updateDoc(doc(cust1Db, 'orders', 'order-valid-1'), { paymentStatus: 'paid' })
  );
  await assertFails(
    updateDoc(doc(cust1Db, 'users', 'cust-1'), { role: 'admin' })
  );

  // 13. Admin can manage orders
  console.log('Test 13: Admin can manage orders');
  await assertSucceeds(
    updateDoc(doc(adminDb, 'orders', 'order-valid-1'), {
      status: 'confirmed',
      paymentStatus: 'paid',
    })
  );

  // 14. Forged product name in order item denied
  console.log('Test 14: Forged product name in order item denied');
  await assertFails(
    runTransaction(cust1Db, async (tx) => {
      const prodRef = doc(cust1Db, 'products', 'prod-active');
      const orderRef = doc(cust1Db, 'orders', 'order-forged-name');
      tx.update(prodRef, {
        stock: 7,
        lastOrderId: 'order-forged-name',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            {
              productId: 'prod-active',
              name: 'Forged Product Name',
              unitPrice: 12999,
              qty: 1,
              subtotal: 12999,
            },
          ],
          totalAmount: 12999,
        })
      );
    })
  );

  // 15. Valid 4-product atomic order succeeds
  console.log('Test 15: Valid 4-product atomic order succeeds');
  await assertSucceeds(
    runTransaction(cust1Db, async (tx) => {
      const ids = ['prod-active', 'prod-2', 'prod-3', 'prod-4'];
      const refs = ids.map((id) => doc(cust1Db, 'products', id));
      const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));
      const orderRef = doc(cust1Db, 'orders', 'order-valid-4items');

      snaps.forEach((snap, idx) => {
        tx.update(refs[idx], {
          stock: snap.data().stock - 1,
          lastOrderId: 'order-valid-4items',
          updatedAt: serverTimestamp(),
        });
      });

      tx.set(
        orderRef,
        validOrderPayload('cust-1', {
          items: [
            { productId: 'prod-active', name: 'AquaPure RO 8L', unitPrice: 12999, qty: 1, subtotal: 12999 },
            { productId: 'prod-2', name: 'AquaPure UV 7L', unitPrice: 7499, qty: 1, subtotal: 7499 },
            { productId: 'prod-3', name: 'AquaPure UF 18L', unitPrice: 3299, qty: 1, subtotal: 3299 },
            { productId: 'prod-4', name: 'AquaPure TDS Meter', unitPrice: 499, qty: 1, subtotal: 499 },
          ],
          totalAmount: 24296,
        })
      );
    })
  );

  // 16. Approved dealer 4-product atomic order succeeds
  console.log('Test 16: Approved dealer 4-product atomic order');
  await assertSucceeds(
    runTransaction(dealerApprovedDb, async (tx) => {
      const ids = ['prod-active', 'prod-2', 'prod-3', 'prod-4'];
      const refs = ids.map((id) => doc(dealerApprovedDb, 'products', id));
      const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));
      const orderRef = doc(dealerApprovedDb, 'orders', 'order-dealer-4items');

      snaps.forEach((snap, idx) => {
        tx.update(refs[idx], {
          stock: snap.data().stock - 1,
          lastOrderId: 'order-dealer-4items',
          updatedAt: serverTimestamp(),
        });
      });

      tx.set(
        orderRef,
        validOrderPayload('dealer-approved', {
          userRole: 'dealer',
          items: [
            { productId: 'prod-active', name: 'AquaPure RO 8L', unitPrice: 12999, qty: 1, subtotal: 12999 },
            { productId: 'prod-2', name: 'AquaPure UV 7L', unitPrice: 7499, qty: 1, subtotal: 7499 },
            { productId: 'prod-3', name: 'AquaPure UF 18L', unitPrice: 3299, qty: 1, subtotal: 3299 },
            { productId: 'prod-4', name: 'AquaPure TDS Meter', unitPrice: 499, qty: 1, subtotal: 499 },
          ],
          totalAmount: 24296,
        })
      );
    })
  );

  // Verify dealer order ownership and all 4 stock decrements
  const dealerOrderSnap = await getDoc(doc(dealerApprovedDb, 'orders', 'order-dealer-4items'));
  assert.equal(dealerOrderSnap.exists(), true);
  assert.equal(dealerOrderSnap.data().userId, 'dealer-approved');
  assert.equal(dealerOrderSnap.data().userRole, 'dealer');
  for (const pid of ['prod-active', 'prod-2', 'prod-3', 'prod-4']) {
    const pSnap = await getDoc(doc(dealerApprovedDb, 'products', pid));
    assert.equal(pSnap.data().lastOrderId, 'order-dealer-4items');
  }

  // 17. Pending dealer order rejected
  console.log('Test 17: Pending dealer order rejected');
  await assertFails(
    runTransaction(dealerPendingDb, async (tx) => {
      const prodRef = doc(dealerPendingDb, 'products', 'prod-active');
      const orderRef = doc(dealerPendingDb, 'orders', 'order-dealer-pending');
      tx.update(prodRef, {
        stock: 5,
        lastOrderId: 'order-dealer-pending',
        updatedAt: serverTimestamp(),
      });
      tx.set(
        orderRef,
        validOrderPayload('dealer-pending', {
          userRole: 'dealer',
          items: [
            {
              productId: 'prod-active',
              name: 'AquaPure RO 8L',
              unitPrice: 12999,
              qty: 1,
              subtotal: 12999,
            },
          ],
          totalAmount: 12999,
        })
      );
    })
  );

  // 18. Unauthenticated user and authenticated customer cannot read dealerPricing
  console.log('Test 18: Unauthenticated and customer reads on dealerPricing denied');
  await assertFails(getDoc(doc(unauthDb, 'dealerPricing', 'prod-active')));
  await assertFails(getDoc(doc(cust1Db, 'dealerPricing', 'prod-active')));

  // 19. Approved dealer can read dealerPricing; customer can read active public product without dealer fields
  console.log('Test 19: Approved dealer reads dealerPricing and customer reads active product');
  const dpSnap = await assertSucceeds(getDoc(doc(dealerApprovedDb, 'dealerPricing', 'prod-active')));
  assert.equal(dpSnap.data().dealerPrice, 9999);
  const pubProdSnap = await assertSucceeds(getDoc(doc(cust1Db, 'products', 'prod-active')));
  assert.equal('dealerPrice' in pubProdSnap.data(), false);
  assert.equal('dealerPricing' in pubProdSnap.data(), false);

  // 20. Wishlist ownership: owner can manage, other user denied
  console.log('Test 20: Wishlist ownership enforced');
  await assertSucceeds(
    setDoc(doc(cust1Db, 'users', 'cust-1', 'wishlist', 'prod-active'), {
      productId: 'prod-active',
      name: 'AquaPure RO 8L',
      price: 12999,
    })
  );
  await assertSucceeds(getDoc(doc(cust1Db, 'users', 'cust-1', 'wishlist', 'prod-active')));
  await assertFails(getDoc(doc(cust2Db, 'users', 'cust-1', 'wishlist', 'prod-active')));
  await assertFails(
    setDoc(doc(cust2Db, 'users', 'cust-1', 'wishlist', 'prod-2'), {
      productId: 'prod-2',
      name: 'AquaPure UV 7L',
      price: 7499,
    })
  );
  await assertSucceeds(deleteDoc(doc(cust1Db, 'users', 'cust-1', 'wishlist', 'prod-active')));

  // 21. Saved addresses ownership: owner can manage, other user denied
  console.log('Test 21: Saved addresses ownership enforced');
  await assertSucceeds(
    setDoc(doc(cust1Db, 'users', 'cust-1', 'addresses', 'addr-1'), {
      label: 'Home',
      name: 'Aarav Sharma',
      phone: '9876543210',
      line1: '12 MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      isDefault: true,
    })
  );
  await assertFails(getDoc(doc(cust2Db, 'users', 'cust-1', 'addresses', 'addr-1')));
  await assertFails(deleteDoc(doc(cust2Db, 'users', 'cust-1', 'addresses', 'addr-1')));
  await assertSucceeds(deleteDoc(doc(cust1Db, 'users', 'cust-1', 'addresses', 'addr-1')));

  // 22. Permitted profile update succeeds; role/dealerStatus escalation denied
  console.log('Test 22: Profile update preserves role protection');
  await assertSucceeds(
    updateDoc(doc(cust1Db, 'users', 'cust-1'), {
      name: 'Aarav Updated',
      phone: '9876543210',
    })
  );
  await assertFails(
    updateDoc(doc(cust1Db, 'users', 'cust-1'), { dealerStatus: 'approved' })
  );

  // 23. Service requests: customer creates pending & reads own; cannot read other or self-resolve
  console.log('Test 23: Service request customer ownership & status protection');
  await assertSucceeds(
    setDoc(doc(cust1Db, 'serviceRequests', 'sr-1'), {
      userId: 'cust-1',
      customerName: 'Aarav Sharma',
      customerEmail: 'cust1@example.com',
      customerPhone: '9876543210',
      productName: 'AquaPure RO 8L',
      issueType: 'installation',
      description: 'Need wall mount installation',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(getDoc(doc(cust1Db, 'serviceRequests', 'sr-1')));
  await assertFails(getDoc(doc(cust2Db, 'serviceRequests', 'sr-1')));
  await assertFails(updateDoc(doc(cust1Db, 'serviceRequests', 'sr-1'), { status: 'resolved' }));

  // 24. Service requests: admin can read and update status
  console.log('Test 24: Admin manages service requests');
  await assertSucceeds(
    updateDoc(doc(adminDb, 'serviceRequests', 'sr-1'), {
      status: 'in_progress',
      adminNotes: 'Technician assigned',
    })
  );

  assert.ok(true);
  console.log('All 24 Firestore security rules tests passed.');
} finally {
  await testEnv.cleanup();
}
