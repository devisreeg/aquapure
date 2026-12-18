import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Package,
  Plus,
  Power,
  Search,
  X,
} from 'lucide-react';
import { PRODUCT_CATEGORIES, type ProductCategory } from '@aquapure/shared';
import {
  createProduct,
  setProductActiveStatus,
  subscribeToAllProducts,
  updateProduct,
  updateProductStock,
  validateProductInput,
  type AdminProduct,
  type ProductFormInput,
  type ProductValidationErrors,
} from '../services/adminProductService';
import { StatusBadge } from '../components/StatusBadge';
import { ProductThumbnail } from '../components/ProductThumbnail';
import { formatCurrency } from '../utils/formatters';

type CategoryFilter = 'ALL' | ProductCategory;
type AvailabilityFilter = 'all' | 'active' | 'inactive' | 'out_of_stock';

const PAGE_SIZE = 10;

interface ProductFormState {
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: string;
  originalPrice: string;
  stock: string;
  imageUrl: string;
  isActive: boolean;
  technology: string;
  storageCapacity: string;
  warranty: string;
}

const EMPTY_FORM_STATE: ProductFormState = {
  sku: '',
  name: '',
  brand: 'AquaPure',
  category: 'RO',
  description: '',
  price: '',
  originalPrice: '',
  stock: '0',
  imageUrl: '',
  isActive: true,
  technology: '',
  storageCapacity: '',
  warranty: '',
};

function toFormState(product: AdminProduct): ProductFormState {
  return {
    sku: product.sku || product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    description: product.description,
    price: String(product.price),
    originalPrice:
      product.originalPrice !== null && product.originalPrice !== undefined
        ? String(product.originalPrice)
        : '',
    stock: String(product.stock),
    imageUrl: product.imageUrl,
    isActive: product.isActive,
    technology: product.technology,
    storageCapacity: product.storageCapacity,
    warranty: product.warranty,
  };
}

function toProductFormInput(form: ProductFormState): ProductFormInput {
  const parsedPrice = Number(form.price.trim());
  const trimmedOriginal = form.originalPrice.trim();
  const parsedOriginal = trimmedOriginal === '' ? null : Number(trimmedOriginal);
  const parsedStock = Number(form.stock.trim());

  return {
    sku: form.sku,
    name: form.name,
    brand: form.brand,
    category: form.category,
    description: form.description,
    price: parsedPrice,
    originalPrice: parsedOriginal,
    stock: parsedStock,
    imageUrl: form.imageUrl,
    isActive: form.isActive,
    technology: form.technology,
    storageCapacity: form.storageCapacity,
    warranty: form.warranty,
  };
}

export function ProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [formState, setFormState] = useState<ProductFormState>(EMPTY_FORM_STATE);
  const [formErrors, setFormErrors] = useState<ProductValidationErrors>({});
  const [savingForm, setSavingForm] = useState(false);

  const [pendingToggleProduct, setPendingToggleProduct] =
    useState<AdminProduct | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAllProducts(
      (data) => {
        setProducts(data);
        setLoading(false);
      },
      (error) => {
        setLoadError(error.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryFilter !== 'ALL' && product.category !== categoryFilter) {
        return false;
      }
      if (availabilityFilter === 'active' && !product.isActive) {
        return false;
      }
      if (availabilityFilter === 'inactive' && product.isActive) {
        return false;
      }
      if (availabilityFilter === 'out_of_stock' && product.stock > 0) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.id.toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, categoryFilter, availabilityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, availabilityFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredProducts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredProducts, currentPage]);

  const activeCount = useMemo(
    () => products.filter((p) => p.isActive).length,
    [products]
  );
  const outOfStockCount = useMemo(
    () => products.filter((p) => p.stock === 0).length,
    [products]
  );

  function openCreateModal() {
    setEditingProduct(null);
    setFormState(EMPTY_FORM_STATE);
    setFormErrors({});
    setActionError(null);
    setIsFormOpen(true);
  }

  function openEditModal(product: AdminProduct) {
    setEditingProduct(product);
    setFormState(toFormState(product));
    setFormErrors({});
    setActionError(null);
    setIsFormOpen(true);
  }

  function closeFormModal() {
    if (savingForm) {
      return;
    }
    setIsFormOpen(false);
    setEditingProduct(null);
    setFormErrors({});
  }

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActionError(null);
    setSuccessMessage(null);

    const payload = toProductFormInput(formState);
    const errors = validateProductInput(payload, {
      isEditing: Boolean(editingProduct),
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSavingForm(true);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
        setSuccessMessage(`Updated "${payload.name.trim()}".`);
      } else {
        const createdId = await createProduct(payload);
        setSuccessMessage(
          `Created "${payload.name.trim()}" (SKU: ${createdId}).`
        );
      }
      setIsFormOpen(false);
      setEditingProduct(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to save product.'
      );
    } finally {
      setSavingForm(false);
    }
  }

  async function handleQuickStockAdjust(product: AdminProduct, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    if (nextStock === product.stock) {
      return;
    }
    setActionError(null);
    setSuccessMessage(null);
    setUpdatingStockId(product.id);
    try {
      await updateProductStock(product.id, nextStock);
      setSuccessMessage(`Stock for "${product.name}" updated to ${nextStock}.`);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update stock.'
      );
    } finally {
      setUpdatingStockId(null);
    }
  }

  async function handleConfirmToggleActive() {
    if (!pendingToggleProduct) {
      return;
    }
    const target = pendingToggleProduct;
    const nextActive = !target.isActive;
    setActionError(null);
    setSuccessMessage(null);
    setTogglingId(target.id);
    try {
      await setProductActiveStatus(target.id, nextActive);
      setSuccessMessage(
        nextActive
          ? `Reactivated "${target.name}" in customer catalog.`
          : `Deactivated "${target.name}". Existing order history is preserved.`
      );
      setPendingToggleProduct(null);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update product availability.'
      );
    } finally {
      setTogglingId(null);
    }
  }

  const startItem =
    filteredProducts.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, filteredProducts.length);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Product Catalog</h2>
          <p className="text-sm text-slate-500">
            {products.length} total SKUs • {activeCount} active • {outOfStockCount}{' '}
            out of stock
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#082B45] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B3B5E]"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, brand, or SKU..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability"
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(e.target.value as AvailabilityFilter)
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Feedback Banners */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {(loadError || actionError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{loadError || actionError}</span>
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Package className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              No matching products
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {products.length === 0
                ? 'Add your first AquaPure product to publish it to the mobile catalog.'
                : 'Try adjusting your search query, category, or availability filter.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Stock</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.map((product) => {
                    const isStockUpdating = updatingStockId === product.id;
                    return (
                      <tr key={product.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <ProductThumbnail
                              imageUrl={product.imageUrl}
                              alt={product.name}
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {product.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {product.brand} •{' '}
                                <span className="font-mono">{product.sku}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-700">
                          {product.category}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {formatCurrency(product.price)}
                          </p>
                          {product.originalPrice &&
                            product.originalPrice > product.price && (
                              <p className="text-xs text-slate-400 line-through">
                                {formatCurrency(product.originalPrice)}
                              </p>
                            )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1">
                            <button
                              type="button"
                              disabled={isStockUpdating || product.stock <= 0}
                              onClick={() => void handleQuickStockAdjust(product, -1)}
                              aria-label={`Decrease stock for ${product.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded bg-white text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-100 disabled:opacity-40"
                            >
                              -
                            </button>
                            <span
                              className={`min-w-7 text-center text-xs font-semibold ${
                                product.stock === 0
                                  ? 'text-rose-600'
                                  : product.stock <= 5
                                    ? 'text-amber-700'
                                    : 'text-slate-800'
                              }`}
                            >
                              {product.stock}
                            </span>
                            <button
                              type="button"
                              disabled={isStockUpdating}
                              onClick={() => void handleQuickStockAdjust(product, 1)}
                              aria-label={`Increase stock for ${product.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded bg-white text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-100 disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="flex flex-col gap-1">
                            <StatusBadge
                              label={product.isActive ? 'Active' : 'Inactive'}
                              tone={product.isActive ? 'emerald' : 'slate'}
                            />
                            {product.stock === 0 && (
                              <StatusBadge label="Out of Stock" tone="rose" />
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-cyan-300 hover:text-cyan-700"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingToggleProduct(product)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                product.isActive
                                  ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                              {product.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-800">{startItem}</span>
                –<span className="font-semibold text-slate-800">{endItem}</span> of{' '}
                <span className="font-semibold text-slate-800">
                  {filteredProducts.length}
                </span>{' '}
                products
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <span className="text-xs font-semibold text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-form-title"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
                  {editingProduct ? 'Edit Product' : 'New Product'}
                </p>
                <h3
                  id="product-form-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {editingProduct ? editingProduct.name : 'Add Catalog Product'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close product form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} noValidate className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prod-sku"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    SKU / Product ID *
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    value={formState.sku}
                    disabled={Boolean(editingProduct)}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, sku: e.target.value }))
                    }
                    placeholder="e.g. aqp-ro-11"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  {formErrors.sku && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.sku}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-category"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Category *
                  </label>
                  <select
                    id="prod-category"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                  >
                    {PRODUCT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  {formErrors.category && (
                    <p className="mt-1 text-xs text-rose-600">
                      {formErrors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Product Name *
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, name: e.target.value }))
                    }
                    placeholder="AquaPure SmartRO 10L"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                  {formErrors.name && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-brand"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Brand *
                  </label>
                  <input
                    id="prod-brand"
                    type="text"
                    value={formState.brand}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, brand: e.target.value }))
                    }
                    placeholder="AquaPure"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                  {formErrors.brand && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.brand}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-price"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Selling Price (INR) *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1"
                    step="1"
                    value={formState.price}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, price: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                  {formErrors.price && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.price}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-original-price"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Original MRP (Optional)
                  </label>
                  <input
                    id="prod-original-price"
                    type="number"
                    min="1"
                    step="1"
                    value={formState.originalPrice}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        originalPrice: e.target.value,
                      }))
                    }
                    placeholder="Leave blank if none"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                  {formErrors.originalPrice && (
                    <p className="mt-1 text-xs text-rose-600">
                      {formErrors.originalPrice}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-stock"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Stock Quantity *
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    step="1"
                    value={formState.stock}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, stock: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                  {formErrors.stock && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.stock}</p>
                  )}
                </div>

                <div className="flex items-end pb-1">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={formState.isActive}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                    />
                    Active in customer catalog
                  </label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-description"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Description *
                </label>
                <textarea
                  id="prod-description"
                  rows={3}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, description: e.target.value }))
                  }
                  placeholder="Describe purification stages, ideal water source, and key benefits..."
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formErrors.description}
                  </p>
                )}
              </div>

              {/* Image URL & Live Preview */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex items-start gap-4">
                  <ProductThumbnail
                    imageUrl={formState.imageUrl}
                    alt={formState.name || 'Product preview'}
                    sizeClass="h-16 w-16"
                  />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="prod-image-url"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Image URL (Optional)
                    </label>
                    <input
                      id="prod-image-url"
                      type="url"
                      value={formState.imageUrl}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, imageUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none"
                    />
                    {formErrors.imageUrl && (
                      <p className="mt-1 text-xs text-rose-600">
                        {formErrors.imageUrl}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional Specifications */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="prod-tech"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Technology
                  </label>
                  <input
                    id="prod-tech"
                    type="text"
                    value={formState.technology}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, technology: e.target.value }))
                    }
                    placeholder="e.g. RO + UV"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prod-capacity"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Storage Capacity
                  </label>
                  <input
                    id="prod-capacity"
                    type="text"
                    value={formState.storageCapacity}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        storageCapacity: e.target.value,
                      }))
                    }
                    placeholder="e.g. 10L"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prod-warranty"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Warranty
                  </label>
                  <input
                    id="prod-warranty"
                    type="text"
                    value={formState.warranty}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, warranty: e.target.value }))
                    }
                    placeholder="e.g. 1 Year"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={closeFormModal}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="rounded-xl bg-[#082B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5E] disabled:opacity-60"
                >
                  {savingForm
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Deactivate / Activate Modal */}
      {pendingToggleProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-toggle-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3
              id="confirm-toggle-title"
              className="text-base font-bold text-slate-900"
            >
              {pendingToggleProduct.isActive
                ? 'Deactivate Product?'
                : 'Reactivate Product?'}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {pendingToggleProduct.isActive
                ? `"${pendingToggleProduct.name}" will be hidden from the customer mobile catalog immediately, while preserving existing order history references.`
                : `"${pendingToggleProduct.name}" will become visible again in the customer mobile catalog immediately.`}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={togglingId === pendingToggleProduct.id}
                onClick={() => setPendingToggleProduct(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={togglingId === pendingToggleProduct.id}
                onClick={() => void handleConfirmToggleActive()}
                className={`rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
                  pendingToggleProduct.isActive
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {togglingId === pendingToggleProduct.id
                  ? 'Updating...'
                  : pendingToggleProduct.isActive
                    ? 'Confirm Deactivate'
                    : 'Confirm Activate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
