import React, { useMemo, useState } from 'react';
import {
  Check,
  Droplet,
  Eye,
  Info,
  Minus,
  Plus,
  Repeat,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import type { Product } from '../types';

interface ProductCatalogProps {
  products: Product[];
  activeCategory: string;
  searchQuery: string;
  onCategoryChange: (cat: string) => void;
  onAddToCart: (product: Product, quantity: number, isSubscription: boolean) => void;
}

const CATEGORIES = [
  'All',
  '20L Jars',
  'Mineral Water',
  'Spring Water',
  'Soda & Mixers',
  'Flavored Fizz',
  'Custom Packaging',
  'Accessories',
];

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onAddToCart,
}) => {
  const [subModeMap, setSubModeMap] = useState<Record<string, boolean>>({});
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catMatch =
        activeCategory === 'All' ||
        p.category.toLowerCase() === activeCategory.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brandLine.toLowerCase().includes(q) ||
        p.packSize.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [products, activeCategory, searchQuery]);

  const getQty = (id: string) => qtyMap[id] ?? 1;
  const isSub = (p: Product) => (p.subscribable ? Boolean(subModeMap[p.id]) : false);

  const handleAdd = (p: Product) => {
    const qty = getQty(p.id);
    const sub = isSub(p);
    onAddToCart(p, qty, sub);
    setAddedId(p.id);
    setTimeout(() => setAddedId((curr) => (curr === p.id ? null : curr)), 1500);
  };

  return (
    <section id="products" className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4">
        {/* Section Heading */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#00A896]">
              <Droplet className="h-3.5 w-3.5" />
              Our Brands, Your Trust
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-[#0F292E] sm:text-4xl">
              Shop Od Roots Hydration & Beverages
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Choose one-time doorstep delivery or toggle <strong>Subscribe &amp; Save 15%</strong> for automated recurring refills.
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-500">
            Showing <strong className="text-[#0F292E]">{filteredProducts.length}</strong> of {products.length} products
          </div>
        </div>

        {/* Category Tabs */}
        <div className="mt-7 flex items-center gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  active
                    ? 'bg-[#00A896] text-white shadow-sm shadow-teal-600/20'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#00A896] hover:text-[#00A896]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center">
            <p className="font-display text-lg font-bold text-[#0F292E]">No matching products found</p>
            <p className="mt-1 text-sm text-slate-500">Try clearing your search or switching back to All categories.</p>
            <button
              type="button"
              onClick={() => onCategoryChange('All')}
              className="mt-4 rounded-full bg-[#00A896] px-5 py-2 text-sm font-bold text-white cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const qty = getQty(product.id);
              const subActive = isSub(product);
              const activePrice = subActive ? product.subscriptionPrice : product.price;
              const discountPct = Math.round(((product.mrp - activePrice) / product.mrp) * 100);

              return (
                <div
                  key={product.id}
                  className="group flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-xl hover:shadow-teal-900/5"
                >
                  <div>
                    {/* Image & Badges */}
                    <div className="relative overflow-hidden rounded-2xl bg-[#F4FBF9] p-3">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#008577] shadow-xs">
                          {product.badge}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickViewProduct(product)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-xs transition hover:bg-[#00A896] hover:text-white cursor-pointer"
                          title="View mineral & nutrition details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                      <img
                        src={product.image}
                        alt={product.name}
                        className="mx-auto mt-2 h-44 w-44 object-contain transition duration-300 group-hover:scale-105"
                      />
                    </div>

                    {/* Title & Meta */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#00A896]">
                        <span>{product.brandLine}</span>
                        <span className="text-slate-500">{product.packSize}</span>
                      </div>
                      <h3 className="mt-1 font-display text-base font-extrabold text-[#0F292E] leading-snug">
                        {product.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {product.subtitle}
                      </p>
                    </div>

                    {/* One-Time vs Subscribe Toggle */}
                    {product.subscribable && (
                      <div className="mt-3 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setSubModeMap((m) => ({ ...m, [product.id]: false }))}
                          className={`rounded-lg py-1.5 transition cursor-pointer ${
                            !subActive
                              ? 'bg-white text-[#0F292E] shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          One-Time
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubModeMap((m) => ({ ...m, [product.id]: true }))}
                          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition cursor-pointer ${
                            subActive
                              ? 'bg-[#00A896] text-white shadow-xs'
                              : 'text-[#008577] hover:bg-white/60'
                          }`}
                        >
                          <Repeat className="h-3 w-3" />
                          Sub &amp; Save
                        </button>
                      </div>
                    )}

                    {product.isReturnableJar && (
                      <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                        <Info className="h-3.5 w-3.5 shrink-0" />
                        <span>₹150 refundable jar deposit if no empty jar</span>
                      </div>
                    )}
                  </div>

                  {/* Price & Add Controls */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-xl font-extrabold text-[#0F292E]">
                          ₹{activePrice}
                        </span>
                        {product.mrp > activePrice && (
                          <span className="text-xs text-slate-400 line-through">₹{product.mrp}</span>
                        )}
                      </div>
                      {discountPct > 0 && (
                        <span className="rounded-md bg-[#E6F7F5] px-2 py-0.5 text-[11px] font-extrabold text-[#008577]">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                        <button
                          type="button"
                          onClick={() =>
                            setQtyMap((m) => ({ ...m, [product.id]: Math.max(1, qty - 1) }))
                          }
                          className="p-2 text-slate-600 hover:text-[#00A896] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-extrabold text-[#0F292E]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQtyMap((m) => ({ ...m, [product.id]: qty + 1 }))}
                          className="p-2 text-slate-600 hover:text-[#00A896] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-extrabold transition cursor-pointer ${
                          addedId === product.id
                            ? 'bg-[#0F292E] text-white'
                            : 'bg-[#00A896] text-white hover:bg-[#008577]'
                        }`}
                      >
                        {addedId === product.id ? (
                          <>
                            <Check className="h-4 w-4" /> Added
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="h-4 w-4" /> Add to Cart
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid gap-6 sm:grid-cols-2 items-center">
              <div className="rounded-2xl bg-[#F4FBF9] p-6 text-center">
                <img
                  src={quickViewProduct.image}
                  alt={quickViewProduct.name}
                  className="mx-auto h-56 w-56 object-contain"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-[#E6F7F5] px-3 py-1 text-xs font-bold text-[#008577]">
                  <Sparkles className="h-3.5 w-3.5" /> {quickViewProduct.brandLine}
                </div>
                <h3 className="mt-2 font-display text-2xl font-extrabold text-[#0F292E]">
                  {quickViewProduct.name}
                </h3>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {quickViewProduct.packSize}
                </p>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {quickViewProduct.description}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-500">TDS Range</span>
                    <div className="font-bold text-[#0F292E]">{quickViewProduct.tds}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Balanced pH</span>
                    <div className="font-bold text-[#0F292E]">{quickViewProduct.ph}</div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {quickViewProduct.minerals.map((m) => (
                    <span
                      key={m}
                      className="rounded-full border border-teal-100 bg-[#F4FBF9] px-2.5 py-1 text-[11px] font-semibold text-[#008577]"
                    >
                      {m}
                    </span>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <span className="font-display text-2xl font-extrabold text-[#0F292E]">
                      ₹{quickViewProduct.price}
                    </span>
                    <span className="ml-2 text-xs text-slate-400 line-through">
                      ₹{quickViewProduct.mrp}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(quickViewProduct, 1, false);
                      setQuickViewProduct(null);
                    }}
                    className="rounded-full bg-[#00A896] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#008577] cursor-pointer"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
