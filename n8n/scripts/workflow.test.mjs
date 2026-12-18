import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildInstagramPayload,
  selectProductForDailyPost,
} from './productSelection.mjs';

const SAMPLE_PRODUCTS = [
  {
    id: 'aqp-ro-01',
    name: 'AquaPure PureFlow RO 8L',
    brand: 'AquaPure',
    category: 'RO',
    price: 12999,
    stock: 20,
    isActive: true,
    imageUrl: '',
  },
  {
    id: 'aqp-ro-10',
    name: 'PureFlow Demo StudioRO 5L',
    brand: 'PureFlow Demo',
    category: 'RO',
    price: 8999,
    stock: 0,
    isActive: true,
    imageUrl: '',
  },
  {
    id: 'aqp-uv-01',
    name: 'AquaPure CrystalUV 7L',
    brand: 'AquaPure',
    category: 'UV',
    price: 7499,
    stock: 15,
    isActive: false,
    imageUrl: '',
  },
  {
    id: 'aqp-rouv-01',
    name: 'AquaPure Grand RO+UV 10L',
    brand: 'AquaPure Pro',
    category: 'RO + UV',
    price: 17499,
    stock: 18,
    isActive: true,
    imageUrl: 'https://cdn.example.com/aqp-rouv-01.jpg',
  },
];

test('excludes inactive and out-of-stock products', () => {
  const result = selectProductForDailyPost(SAMPLE_PRODUCTS, [], {
    now: new Date('2026-12-17T04:30:00Z'),
  });

  assert.equal(result.skipExecution, false);
  assert.equal(result.productId, 'aqp-ro-01');
  assert.equal(result.dryRun, true);
});

test('skips products posted within cooldown window and selects next eligible SKU', () => {
  const logs = [
    {
      productId: 'aqp-ro-01',
      status: 'success',
      mode: 'live',
      postedAt: '2026-12-16T04:30:00Z',
    },
  ];

  const result = selectProductForDailyPost(SAMPLE_PRODUCTS, logs, {
    now: new Date('2026-12-17T04:30:00Z'),
  });

  assert.equal(result.skipExecution, false);
  assert.equal(result.productId, 'aqp-rouv-01');
});

test('prevents duplicate live posts on the same Asia/Kolkata calendar day', () => {
  const logs = [
    {
      productId: 'aqp-ro-01',
      status: 'success',
      mode: 'live',
      postedAt: '2026-12-17T04:30:00Z', // 10:00 AM IST on 2026-12-17
    },
  ];

  const result = selectProductForDailyPost(SAMPLE_PRODUCTS, logs, {
    now: new Date('2026-12-17T08:00:00Z'), // 13:30 PM IST on 2026-12-17
  });

  assert.equal(result.skipExecution, true);
  assert.match(result.reason, /already published/i);
});

test('dry-run logs do not block subsequent dry-run tests on the same day', () => {
  const logs = [
    {
      productId: 'aqp-ro-01',
      status: 'success',
      mode: 'dry_run',
      postedAt: '2026-12-17T04:30:00Z',
    },
  ];

  const result = selectProductForDailyPost(SAMPLE_PRODUCTS, logs, {
    now: new Date('2026-12-17T08:00:00Z'),
    dryRun: true,
  });

  assert.equal(result.skipExecution, false);
  assert.equal(result.productId, 'aqp-rouv-01');
});

test('buildInstagramPayload disables Meta API call in dry-run mode or without HTTPS image', () => {
  const selection = selectProductForDailyPost(SAMPLE_PRODUCTS, [], {
    now: new Date('2026-12-17T04:30:00Z'),
    dryRun: false,
  });

  const missingImagePayload = buildInstagramPayload({
    selection,
    captionText: 'Pure water for your home.',
    hostedImageUrl: '',
  });
  assert.equal(missingImagePayload.hasPublicHttpsImage, false);
  assert.equal(missingImagePayload.shouldCallMetaApi, false);

  const validLivePayload = buildInstagramPayload({
    selection,
    captionText: 'Pure water for your home.',
    hostedImageUrl: 'https://res.cloudinary.com/demo/image/upload/aqp-ro-01.png',
  });
  assert.equal(validLivePayload.hasPublicHttpsImage, true);
  assert.equal(validLivePayload.shouldCallMetaApi, true);
});
