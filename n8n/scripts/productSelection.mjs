/**
 * Formats a Date into YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function getIstDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Selects the next eligible active, in-stock product while preventing
 * same-day duplicate live posts and prioritizing products not posted recently.
 */
export function selectProductForDailyPost(
  products,
  logs,
  options = {}
) {
  const now = options.now ?? new Date();
  const cooldownDays = options.cooldownDays ?? 7;
  const dryRun = options.dryRun !== false;
  const istDate = getIstDateString(now);

  const alreadyPostedToday = logs.some((log) => {
    if (log.status !== 'success' || log.mode !== 'live' || !log.postedAt) {
      return false;
    }
    return getIstDateString(new Date(log.postedAt)) === istDate;
  });

  if (alreadyPostedToday) {
    return {
      skipExecution: true,
      reason: `Live post already published for ${istDate} (Asia/Kolkata).`,
    };
  }

  const activeInStock = products.filter(
    (p) => p && p.isActive === true && Number(p.stock) > 0
  );

  if (activeInStock.length === 0) {
    return {
      skipExecution: true,
      reason: 'No active, in-stock products available in Firestore.',
    };
  }

  const lastPostedByProduct = new Map();
  for (const log of logs) {
    if (log.status !== 'success' || !log.productId || !log.postedAt) {
      continue;
    }
    const prev = lastPostedByProduct.get(log.productId);
    if (!prev || String(log.postedAt) > prev) {
      lastPostedByProduct.set(log.productId, String(log.postedAt));
    }
  }

  const cutoffIso = new Date(
    now.getTime() - cooldownDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const notRecentlyPosted = activeInStock.filter((p) => {
    const id = p.id || p.sku;
    const last = lastPostedByProduct.get(id);
    return !last || last < cutoffIso;
  });

  const pool = [...(notRecentlyPosted.length > 0 ? notRecentlyPosted : activeInStock)];
  pool.sort((a, b) => {
    const aId = a.id || a.sku || a.name;
    const bId = b.id || b.sku || b.name;
    const aLast = lastPostedByProduct.get(aId) || '';
    const bLast = lastPostedByProduct.get(bId) || '';
    if (aLast !== bLast) {
      return aLast.localeCompare(bLast);
    }
    return String(aId).localeCompare(String(bId));
  });

  const selected = pool[0];
  const productId = selected.id || selected.sku;

  return {
    skipExecution: false,
    dryRun,
    istDate,
    productId,
    product: {
      id: productId,
      name: selected.name,
      brand: selected.brand || 'AquaPure',
      category: selected.category || 'RO',
      description: selected.description || '',
      price: Number(selected.price || 0),
      originalPrice: selected.originalPrice ?? null,
      imageUrl: selected.imageUrl || '',
      technology: selected.technology || '',
      storageCapacity: selected.storageCapacity || '',
      warranty: selected.warranty || '',
      features: Array.isArray(selected.features) ? selected.features : [],
      stock: Number(selected.stock || 0),
    },
  };
}

/**
 * Builds the Instagram media payload and validates that live publishing
 * has a publicly accessible HTTPS image URL.
 */
export function buildInstagramPayload({
  selection,
  captionText,
  hostedImageUrl,
  now = new Date(),
}) {
  const fallbackCaption = `${selection.product.name} — Pure water, better living. Available now on AquaPure for INR ${selection.product.price}. #AquaPure #WaterPurifier #CleanWater`;
  const caption =
    typeof captionText === 'string' && captionText.trim().length > 0
      ? captionText.trim()
      : fallbackCaption;

  const candidateUrl = hostedImageUrl || selection.product.imageUrl || '';
  const hasPublicHttpsImage =
    typeof candidateUrl === 'string' && candidateUrl.startsWith('https://');

  return {
    productId: selection.productId,
    productName: selection.product.name,
    caption,
    imageUrl: hasPublicHttpsImage ? candidateUrl : '',
    hasPublicHttpsImage,
    dryRun: Boolean(selection.dryRun),
    shouldCallMetaApi: !selection.dryRun && hasPublicHttpsImage,
    postedAt: now.toISOString(),
  };
}
