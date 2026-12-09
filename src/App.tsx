import {MessageSquare, Plus, Search, SlidersHorizontal, X} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {CartDrawer} from './components/CartDrawer.tsx';
import {CraftsmanshipSection} from './components/CraftsmanshipSection.tsx';
import {Footer} from './components/Footer.tsx';
import {Header} from './components/Header.tsx';
import {Hero} from './components/Hero.tsx';
import {OwnerDrawer} from './components/OwnerDrawer.tsx';
import {formatSom, ProductCard} from './components/ProductCard.tsx';
import {ProductModal} from './components/ProductModal.tsx';
import type {CartItem, Order, PaymentSettings, Product, ProductCategory, StoreData} from './types.ts';

const FILTER_CATEGORIES: Array<'Баары' | ProductCategory> = [
  'Баары',
  'Торттор',
  'Булочкалар',
  'Пирогдор',
  'Кекстер',
  'Боорсок',
  'Пирожныйлар',
  'Макаронс',
  'Шоколад',
  'Башка',
];

const PAGE_SIZE = 9;

const DEFAULT_SETTINGS: PaymentSettings = {
  phoneNumber: '+996 555 248 890',
  recipientName: 'Татына Асанова',
  bankNames: 'MBank · O!Деньги · Элкарт · Бакай Банк',
  qrNote: 'Татынанын таттуулары — Төлөм чегин WhatsApp аркылуу жиберип коюңуз',
  customQrImage: '',
  smsPhone: '+996 555 248 890',
  smsAutoEnabled: true,
};

function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) {
      return;
    }
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // ignore audio autoplay restrictions
  }
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState<'Баары' | ProductCategory>('Баары');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [manageMode, setManageMode] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('tatyna_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerInitialTab, setOwnerInitialTab] = useState<'products' | 'payment' | 'orders'>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [liveOrderAlert, setLiveOrderAlert] = useState<Order | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('tatyna_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage quota issues
    }
  }, [cart]);

  useEffect(() => {
    async function fetchStore() {
      try {
        const res = await fetch('/api/store');
        if (!res.ok) {
          throw new Error('Маалыматтарды жүктөөдө ката кетти.');
        }
        const data = (await res.json()) as StoreData;
        setProducts(data.products);
        setPaymentSettings(data.paymentSettings);
        setOrders(data.orders);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Серверге туташуу мүмкүн болбоду.');
      } finally {
        setLoading(false);
      }
    }
    fetchStore();
  }, []);

  useEffect(() => {
    const source = new EventSource('/api/orders/stream');
    source.addEventListener('new_order', (event) => {
      try {
        const order = JSON.parse((event as MessageEvent).data) as Order;
        setOrders((prev) => (prev.some((o) => o.id === order.id) ? prev : [order, ...prev]));
        setLiveOrderAlert(order);
        playOrderChime();

        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(`Жаңы буйрутма #${order.orderNumber}`, {
            body: `${order.customerName} · ${formatSom(order.totalAmount)}`,
          });
        }
      } catch {
        // ignore malformed stream payload
      }
    });
    return () => {
      source.close();
    };
  }, []);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {'Баары': products.length};
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((product) => {
      const matchesCat =
        selectedCategory === 'Баары' || product.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });

    if (selectedCategory === 'Баары' && !searchQuery.trim()) {
      return [...list].sort((a, b) => {
        const aIsCustom = !a.id.startsWith('prod-') || a.createdAt > '2026-12-06T00:00:00.000Z';
        const bIsCustom = !b.id.startsWith('prod-') || b.createdAt > '2026-12-06T00:00:00.000Z';
        if (aIsCustom !== bIsCustom) {
          return aIsCustom ? -1 : 1;
        }
        const aHasImg = Boolean(a.image);
        const bHasImg = Boolean(b.image);
        if (aHasImg !== bHasImg) {
          return aHasImg ? -1 : 1;
        }
        return 0;
      });
    }

    return list;
  }, [products, selectedCategory, searchQuery]);

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  function getCartQuantity(productId: string): number {
    return cart.find((item) => item.product.id === productId)?.quantity ?? 0;
  }

  function handleAddToCart(product: Product, quantity = 1) {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? {...i, quantity: i.quantity + quantity} : i,
        );
      }
      return [...prev, {product, quantity}];
    });
    showToast(`«${product.name}» себетке кошулду`);
  }

  function handleUpdateCartQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? {...i, quantity} : i)),
    );
  }

  function handleRemoveFromCart(productId: string) {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }

  async function handleAddProduct(payload: Omit<Product, 'id' | 'createdAt' | 'inStock'>) {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Товарды кошууда ката кетти.');
    }
    const created = data as Product;
    setProducts((prev) => [created, ...prev]);
    showToast(`«${created.name}» каталогго кошулду`);
  }

  async function handleUpdateProduct(id: string, payload: Partial<Product>) {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Өзгөртүүдө ката кетти.');
    }
    const updated = data as Product;
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    setCart((prev) =>
      prev.map((item) => (item.product.id === id ? {...item, product: updated} : item)),
    );
    setEditingProduct(null);
    showToast(`«${updated.name}» жаңыртылды`);
  }

  async function handleDeleteProduct(id: string) {
    const target = products.find((p) => p.id === id);
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      showToast('Товарды өчүрүүдө ката кетти.');
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((item) => item.product.id !== id));
    if (target) {
      showToast(`«${target.name}» өчүрүлдү`);
    }
  }

  async function handleSavePaymentSettings(settings: PaymentSettings) {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      showToast('Төлөм маалыматтарын сактоодо ката кетти.');
      return;
    }
    const updated = (await res.json()) as PaymentSettings;
    setPaymentSettings(updated);
    showToast('Төлөм жана SMS маалыматтары сакталды');
  }

  async function handleUpdateOrderStatus(orderId: string, status: Order['status']) {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({status}),
    });
    if (!res.ok) {
      return;
    }
    const updated = (await res.json()) as Order;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1917]">
      <Header
        cartCount={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        onOpenOwner={() => {
          setEditingProduct(null);
          setOwnerInitialTab('products');
          setOwnerOpen(true);
        }}
      />

      <main className="flex-1">
        <Hero />

        <section id="catalog" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-xs text-[#6B6560] tracking-wide mb-1.5">
                Күнүмдүк витрина · {filteredProducts.length} түрү
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                Таттуулар каталогу
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setOwnerInitialTab('products');
                  setOwnerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Товар кошуу</span>
              </button>

              <button
                type="button"
                onClick={() => setManageMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  manageMode
                    ? 'border-[#6D213C] bg-[#6D213C]/10 text-[#6D213C]'
                    : 'border-[#E8E4DF] bg-white text-[#1C1917] hover:border-[#D6D0C8]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{manageMode ? 'Башкаруу күйүк' : 'Өзгөртүү / Өчүрүү'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            <div
              className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-lg overflow-x-auto max-w-full"
              role="tablist"
              aria-label="Категориялар"
            >
              {FILTER_CATEGORIES.map((category) => {
                const count = categoryCounts[category] ?? 0;
                if (category === 'Башка' && count === 0) {
                  return null;
                }
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === category}
                    onClick={() => {
                      setSelectedCategory(category);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === category
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {category}{' '}
                    <span className="tabular-nums opacity-65">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search
                className="w-4 h-4 text-[#6B6560] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Товардын аты боюнча издөө..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 lg:gap-7">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#E8E4DF] rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#EFECE6]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-24 bg-[#EFECE6] rounded" />
                    <div className="h-5 w-44 bg-[#EFECE6] rounded" />
                    <div className="h-4 w-full bg-[#EFECE6] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="p-8 text-center bg-white border border-[#E8E4DF] rounded-xl">
              <p className="text-sm text-red-700 font-medium">{loadError}</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 text-center bg-white border border-[#E8E4DF] rounded-xl">
              <p className="text-base font-medium text-[#1C1917]">Товар табылган жок</p>
              <p className="mt-1 text-sm text-[#6B6560]">
                Издөөнү өзгөртүңүз же жаңы таттуу кошуңуз.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setOwnerInitialTab('products');
                  setOwnerOpen(true);
                }}
                className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Жаңы товар кошуу</span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-6 lg:gap-7">
                {displayedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQuantity={getCartQuantity(product.id)}
                    manageMode={manageMode}
                    onSelect={setSelectedProduct}
                    onAddToCart={(p) => handleAddToCart(p, 1)}
                    onUpdateQuantity={handleUpdateCartQuantity}
                    onEdit={(p) => {
                      setEditingProduct(p);
                      setOwnerInitialTab('products');
                      setOwnerOpen(true);
                    }}
                    onDelete={(p) => handleDeleteProduct(p.id)}
                  />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1C1917] hover:bg-[#6D213C] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Дагы {Math.min(PAGE_SIZE, filteredProducts.length - visibleCount)} көрсөтүү (
                    {displayedProducts.length} / {filteredProducts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredProducts.length)}
                    className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E8E4DF] hover:border-[#6D213C] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Баарын көрсөтүү ({filteredProducts.length})
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <CraftsmanshipSection paymentSettings={paymentSettings} />
      </main>

      <Footer
        paymentSettings={paymentSettings}
        onOpenOwner={() => {
          setEditingProduct(null);
          setOwnerInitialTab('products');
          setOwnerOpen(true);
        }}
      />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        paymentSettings={paymentSettings}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={() => setCart([])}
        onOrderCreated={(newOrder) => {
          setOrders((prev) => [newOrder, ...prev]);
        }}
      />

      <OwnerDrawer
        open={ownerOpen}
        initialTab={ownerInitialTab}
        editingProduct={editingProduct}
        products={products}
        paymentSettings={paymentSettings}
        orders={orders}
        onClose={() => {
          setOwnerOpen(false);
          setEditingProduct(null);
        }}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onSavePaymentSettings={handleSavePaymentSettings}
        onUpdateOrderStatus={handleUpdateOrderStatus}
      />

      {liveOrderAlert && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 right-5 sm:left-auto sm:right-5 sm:max-w-sm z-40 p-4 bg-white border border-[#E6E0D8] rounded-2xl shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#6D213C]">
                Жаңы буйрутма #{liveOrderAlert.orderNumber}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#1C1917]">
                {liveOrderAlert.customerName} · {formatSom(liveOrderAlert.totalAmount)}
              </p>
              <p className="mt-1 text-xs text-[#6B6560]">
                {liveOrderAlert.smsStatus === 'sent_gateway'
                  ? `SMS ${liveOrderAlert.smsTargetPhone} номерине жөнөтүлдү`
                  : `Телефонго SMS жөнөтүүгө даяр (${liveOrderAlert.smsTargetPhone || paymentSettings.phoneNumber})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLiveOrderAlert(null)}
              className="p-1 text-[#6B6560] hover:text-[#1C1917] cursor-pointer"
              aria-label="Жабуу"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            {liveOrderAlert.smsMessage && (
              <a
                href={`sms:${(liveOrderAlert.smsTargetPhone || paymentSettings.phoneNumber).replace(/[^\d+]/g, '')}?body=${encodeURIComponent(liveOrderAlert.smsMessage)}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>SMS ачуу</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setLiveOrderAlert(null);
                setOwnerInitialTab('orders');
                setOwnerOpen(true);
              }}
              className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3F1EE] hover:bg-[#E8E4DF] rounded-lg transition-colors cursor-pointer"
            >
              Буйрутманы көрүү
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-sm font-medium text-white bg-[#1C1917] rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
