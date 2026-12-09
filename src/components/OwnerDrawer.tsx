import {Bell, Globe, ImagePlus, Loader2, MessageSquare, Pencil, Plus, Trash2, Upload, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {Order, PaymentSettings, Product, ProductCategory} from '../types.ts';
import {formatSom} from './ProductCard.tsx';
import {ProductImage} from './ProductImage.tsx';

const CATEGORIES: ProductCategory[] = [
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

const PRESET_IMAGES = [
  {
    label: 'Медовик',
    url: '/src/assets/images/product_honey_cake_1796658267872.jpg',
  },
  {
    label: 'Фисташка',
    url: '/src/assets/images/product_pistachio_cake_1796658268940.jpg',
  },
  {
    label: 'Наполеон',
    url: '/src/assets/images/product_napoleon_cake_1796659011131.jpg',
  },
  {
    label: 'Кызыл баркыт',
    url: '/src/assets/images/product_red_velvet_cake_1796659012546.jpg',
  },
  {
    label: 'Чизкейк',
    url: '/src/assets/images/product_berry_cheesecake_1796658270193.jpg',
  },
  {
    label: 'Булочка',
    url: '/src/assets/images/product_bulochki_buns_1796659009462.jpg',
  },
  {
    label: 'Пирог',
    url: '/src/assets/images/product_fruit_pie_1796659009313.jpg',
  },
  {
    label: 'Кекс',
    url: '/src/assets/images/product_cupcakes_keks_1796659010212.jpg',
  },
  {
    label: 'Боорсок',
    url: '/src/assets/images/product_boorsok_platter_1796659011416.jpg',
  },
  {
    label: 'Макаронс',
    url: '/src/assets/images/product_macarons_box_1796658269270.jpg',
  },
  {
    label: 'Шоколад тарт',
    url: '/src/assets/images/product_chocolate_tart_1796658270543.jpg',
  },
];

interface InternetImageOption {
  url: string;
  label: string;
  source: 'internet';
}

interface OwnerDrawerProps {
  open: boolean;
  initialTab?: 'products' | 'payment' | 'orders';
  editingProduct: Product | null;
  products: Product[];
  paymentSettings: PaymentSettings;
  orders: Order[];
  onClose: () => void;
  onAddProduct: (payload: Omit<Product, 'id' | 'createdAt' | 'inStock'>) => Promise<void>;
  onUpdateProduct: (id: string, payload: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onSavePaymentSettings: (settings: PaymentSettings) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
}

function compressImageFile(file: File, maxWidth = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Файлды окууда ката кетти.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Сүрөт бош.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function OwnerDrawer({
  open,
  initialTab = 'products',
  editingProduct,
  products,
  paymentSettings,
  orders,
  onClose,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onSavePaymentSettings,
  onUpdateOrderStatus,
}: OwnerDrawerProps) {
  const [tab, setTab] = useState<'products' | 'payment' | 'orders'>(initialTab);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Торттор');
  const [price, setPrice] = useState('');
  const [weight, setWeight] = useState('1 кг');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [tag, setTag] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState('');

  const [internetImages, setInternetImages] = useState<InternetImageOption[]>([]);
  const [searchingImages, setSearchingImages] = useState(false);
  const [searchedForName, setSearchedForName] = useState('');
  const searchAbortRef = useRef<AbortController | null>(null);

  const [phoneNumber, setPhoneNumber] = useState(paymentSettings.phoneNumber);
  const [recipientName, setRecipientName] = useState(paymentSettings.recipientName);
  const [bankNames, setBankNames] = useState(paymentSettings.bankNames);
  const [qrNote, setQrNote] = useState(paymentSettings.qrNote);
  const [customQrImage, setCustomQrImage] = useState(paymentSettings.customQrImage || '');
  const [smsPhone, setSmsPhone] = useState(
    paymentSettings.smsPhone || paymentSettings.phoneNumber,
  );
  const [smsAutoEnabled, setSmsAutoEnabled] = useState(paymentSettings.smsAutoEnabled !== false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (editingProduct) {
      setTab('products');
      setEditId(editingProduct.id);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPrice(String(editingProduct.price));
      setWeight(editingProduct.weight);
      setDescription(editingProduct.description);
      setImage(editingProduct.image || '');
      setTag(editingProduct.tag || '');
      setProductError('');
    }
  }, [editingProduct]);

  useEffect(() => {
    setPhoneNumber(paymentSettings.phoneNumber);
    setRecipientName(paymentSettings.recipientName);
    setBankNames(paymentSettings.bankNames);
    setQrNote(paymentSettings.qrNote);
    setCustomQrImage(paymentSettings.customQrImage || '');
    setSmsPhone(paymentSettings.smsPhone || paymentSettings.phoneNumber);
    setSmsAutoEnabled(paymentSettings.smsAutoEnabled !== false);
  }, [paymentSettings]);

  async function fetchInternetVariants(queryText: string, cat: ProductCategory) {
    const clean = queryText.trim();
    if (clean.length < 3) {
      return;
    }
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSearchingImages(true);
    setSearchedForName(clean);
    try {
      const res = await fetch('/api/search-product-images', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({query: clean, category: cat}),
        signal: controller.signal,
      });
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as {images?: InternetImageOption[]};
      if (Array.isArray(data.images)) {
        setInternetImages(data.images);
      }
    } catch {
      // ignore abort/offline errors gracefully
    } finally {
      if (!controller.signal.aborted) {
        setSearchingImages(false);
      }
    }
  }

  useEffect(() => {
    if (!open || tab !== 'products') {
      return;
    }
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      setInternetImages([]);
      setSearchedForName('');
      return;
    }
    if (trimmed === searchedForName) {
      return;
    }
    const timer = window.setTimeout(() => {
      fetchInternetVariants(trimmed, category);
    }, 750);
    return () => window.clearTimeout(timer);
  }, [name, category, open, tab, searchedForName]);

  if (!open) {
    return null;
  }

  function resetProductForm() {
    setEditId(null);
    setName('');
    setCategory('Торттор');
    setPrice('');
    setWeight('1 кг');
    setDescription('');
    setImage('');
    setTag('');
    setProductError('');
    setInternetImages([]);
    setSearchedForName('');
  }

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    onResult: (dataUrl: string) => void,
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      onResult(compressed);
    } catch {
      setProductError('Сүрөттү жүктөө мүмкүн болбоду.');
    }
  }

  async function handleProductSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProductError('');
    const numericPrice = Number(price);

    if (!name.trim()) {
      setProductError('Товардын атын киргизиңиз.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setProductError('Баасын туура сан менен жазыңыз.');
      return;
    }

    setSavingProduct(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        price: Math.round(numericPrice),
        weight: weight.trim() || '1 кг',
        description:
          description.trim() || 'Табигый азыктардан жаңы даярдалган автордук таттуу.',
        image: image.trim() || undefined,
        tag: tag.trim() || undefined,
      };
      if (editId) {
        await onUpdateProduct(editId, payload);
      } else {
        await onAddProduct(payload);
      }
      resetProductForm();
    } catch (err) {
      setProductError(err instanceof Error ? err.message : 'Сактоодо ката кетти.');
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleSettingsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      await onSavePaymentSettings({
        phoneNumber: phoneNumber.trim(),
        recipientName: recipientName.trim(),
        bankNames: bankNames.trim(),
        qrNote: qrNote.trim(),
        customQrImage: customQrImage.trim(),
        smsPhone: smsPhone.trim() || phoneNumber.trim(),
        smsAutoEnabled,
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleEnableNotifications() {
    if (typeof Notification === 'undefined') {
      return;
    }
    const result = await Notification.requestPermission();
    setNotifPermission(result);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Дүкөндү башкаруу"
    >
      <div
        className="w-full max-w-xl bg-white h-full flex flex-col shadow-2xl border-l border-[#E8E4DF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E8E4DF] flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">Дүкөндү башкаруу</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EE] transition-colors cursor-pointer"
            aria-label="Жабуу"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 pb-2 border-b border-[#E8E4DF]">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3F1EE] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('products')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'products'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Товарлар ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('payment')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'payment'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Төлөм · SMS
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'orders'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Буйрутмалар ({orders.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-8">
          {tab === 'products' && (
            <>
              <form
                onSubmit={handleProductSubmit}
                className="p-5 rounded-2xl bg-[#FAF9F7] border border-[#E8E4DF] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    {editId ? 'Товарды өзгөртүү' : 'Жаңы товар кошуу'}
                  </h3>
                  {editId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-xs text-[#6D213C] hover:underline cursor-pointer"
                    >
                      Жаңы кошууга өтүү
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Товардын аты *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Мисалы: Наполеон торту же Эклер"
                        className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                      />
                      <button
                        type="button"
                        disabled={name.trim().length < 2 || searchingImages}
                        onClick={() => fetchInternetVariants(name, category)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#6D213C] bg-white border border-[#E8E4DF] hover:border-[#6D213C] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        title="Аты боюнча интернеттен сүрөт табуу"
                      >
                        {searchingImages ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" />
                        )}
                        <span className="hidden sm:inline">Сүрөт издөө</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Баасы (сом) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="1500"
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Категория
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ProductCategory)}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Салмагы же саны
                    </label>
                    <input
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="1.2 кг же 6 даана"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Белги (каалоо боюнча)
                    </label>
                    <input
                      type="text"
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      placeholder="Мисалы: Хит же Жаңы"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Сүрөттөмөсү
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Курамы, даамы жөнүндө кыскача..."
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#57534E]">
                        Товардын сүрөтүн тандоо
                      </span>
                      {image && (
                        <button
                          type="button"
                          onClick={() => setImage('')}
                          className="text-xs text-red-700 hover:underline cursor-pointer"
                        >
                          Сүрөттү алып салуу
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                      <div className="w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFECE6] border border-[#E8E4DF] shrink-0">
                        <ProductImage
                          src={image}
                          alt={name.trim() || 'Жаңы таттуу'}
                          category={category}
                        />
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-2.5">
                        <label className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1C1917] bg-white border border-dashed border-[#C7C0B6] hover:border-[#6D213C] hover:text-[#6D213C] rounded-lg transition-colors cursor-pointer">
                          <ImagePlus className="w-4 h-4" />
                          <span>Телефондон же компьютерден сүрөт жүктөө</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, setImage)}
                          />
                        </label>

                        <input
                          type="url"
                          value={image.startsWith('data:') ? '' : image}
                          onChange={(e) => setImage(e.target.value)}
                          placeholder="Же сүрөттүн шилтемесин (URL) чаптаңыз..."
                          className="w-full px-3 py-2 text-xs bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                        />
                      </div>
                    </div>

                    {(searchingImages || internetImages.length > 0) && (
                      <div className="p-3 rounded-xl bg-white border border-[#E8E4DF] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917]">
                            <Globe className="w-3.5 h-3.5 text-[#6D213C]" />
                            <span>Интернеттен табылган варианттар</span>
                          </span>
                          {searchingImages && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#6B6560]">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              Издөөдө...
                            </span>
                          )}
                        </div>

                        {internetImages.length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {internetImages.map((opt, idx) => {
                              const active = image === opt.url;
                              return (
                                <button
                                  key={`${opt.label}-${idx}`}
                                  type="button"
                                  onClick={() => setImage(opt.url)}
                                  className={`rounded-lg overflow-hidden border transition-all cursor-pointer ${
                                    active
                                      ? 'border-[#6D213C] ring-2 ring-[#6D213C]/30'
                                      : 'border-[#E8E4DF] hover:border-[#B5ADA3]'
                                  }`}
                                >
                                  <div className="aspect-[4/3] bg-[#F3F1EE]">
                                    <img
                                      src={opt.url}
                                      alt={opt.label}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <span className="block text-[11px] text-[#6B6560] mb-1.5">
                        Же студия галереясынан тандаңыз:
                      </span>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {PRESET_IMAGES.map((preset) => {
                          const active = image === preset.url;
                          return (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() => setImage(preset.url)}
                              title={preset.label}
                              className={`group relative rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                                active
                                  ? 'border-[#6D213C] ring-2 ring-[#6D213C]/30'
                                  : 'border-[#E8E4DF] hover:border-[#B5ADA3]'
                              }`}
                            >
                              <div className="aspect-[4/3] bg-[#F3F1EE]">
                                <img
                                  src={preset.url}
                                  alt={preset.label}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <span className="block px-1 py-0.5 text-[10px] text-[#1C1917] truncate bg-white text-center">
                                {preset.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {productError && (
                  <p className="text-xs font-medium text-red-700">{productError}</p>
                )}

                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {savingProduct
                      ? 'Сакталууда...'
                      : editId
                        ? 'Өзгөртүүлөрдү сактоо'
                        : 'Каталогго кошуу'}
                  </span>
                </button>
              </form>

              <div>
                <h3 className="text-sm font-semibold text-[#1C1917] mb-3">
                  Учурдагы товарлар ({products.length})
                </h3>
                {products.length === 0 ? (
                  <p className="text-sm text-[#6B6560] py-6 text-center border border-dashed border-[#E8E4DF] rounded-xl">
                    Товарлар тизмеси бош. Жогорудагы формадан жаңы товар кошуңуз.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0ECE6] border border-[#E8E4DF] rounded-xl overflow-hidden">
                    {products.map((product) => (
                      <div
                        key={product.id}
                        className="p-3.5 bg-white flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-11 rounded-md overflow-hidden bg-[#F3F1EE] shrink-0">
                            <ProductImage
                              src={product.image}
                              alt={product.name}
                              category={product.category}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1C1917] truncate">
                              {product.name}
                            </p>
                            <p className="text-xs text-[#6B6560] tabular-nums">
                              {product.category} · {formatSom(product.price)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditId(product.id);
                              setName(product.name);
                              setCategory(product.category);
                              setPrice(String(product.price));
                              setWeight(product.weight);
                              setDescription(product.description);
                              setImage(product.image || '');
                              setTag(product.tag || '');
                            }}
                            className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1EE] rounded-lg transition-colors cursor-pointer"
                            aria-label={`${product.name} өзгөртүү`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(product.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            aria-label={`${product.name} өчүрүү`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'payment' && (
            <form onSubmit={handleSettingsSubmit} className="space-y-4">
              <p className="text-sm text-[#57534E]">
                Кардарлар буйрутма бергенде көрүнүүчү QR код, которуу номери жана жаңы буйрутма
                келгенде SMS түшүүчү номерди ушул жерден башкара аласыз.
              </p>

              <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E8E4DF] space-y-3">
                <h3 className="text-xs font-semibold text-[#1C1917]">
                  Заказ келгенде телефонго SMS / билдирүү
                </h3>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">
                    SMS келе турган телефон номери
                  </label>
                  <input
                    type="tel"
                    value={smsPhone}
                    onChange={(e) => setSmsPhone(e.target.value)}
                    placeholder="+996 555 000 000"
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#1C1917] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smsAutoEnabled}
                    onChange={(e) => setSmsAutoEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#6D213C] rounded"
                  />
                  <span>Жаңы буйрутма түшкөндө автоматтык SMS жана билдирүү жөнөтүү</span>
                </label>

                {notifPermission !== 'unsupported' && (
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#6B6560]">
                      Телефон/браузер эскертмеси:{' '}
                      {notifPermission === 'granted' ? 'Күйгүзүлгөн' : 'Өчүк'}
                    </span>
                    {notifPermission !== 'granted' && (
                      <button
                        type="button"
                        onClick={handleEnableNotifications}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6D213C] bg-white border border-[#E8E4DF] hover:border-[#6D213C] rounded-lg transition-colors cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Билдирүүнү күйгүзүү</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Төлөм которуу номери *
                </label>
                <input
                  type="text"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Алуучунун аты-жөнү *
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Банктар тизмеси
                </label>
                <input
                  type="text"
                  value={bankNames}
                  onChange={(e) => setBankNames(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  QR төлөм эскертмеси
                </label>
                <input
                  type="text"
                  value={qrNote}
                  onChange={(e) => setQrNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#57534E]">
                    Өз банк QR сүрөтүңүз (каалоо боюнча)
                  </label>
                  <label className="inline-flex items-center gap-1 text-xs font-medium text-[#6D213C] hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>QR сүрөт жүктөө</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setCustomQrImage)}
                    />
                  </label>
                </div>
                {customQrImage ? (
                  <div className="flex items-center gap-4 p-3 rounded-lg border border-[#E8E4DF] bg-[#FAF9F7]">
                    <img
                      src={customQrImage}
                      alt="Жүктөлгөн QR"
                      className="w-16 h-16 object-contain bg-white rounded border border-[#E8E4DF]"
                    />
                    <button
                      type="button"
                      onClick={() => setCustomQrImage('')}
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      Өчүрүү (автоматтык QR колдонуу)
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#6B6560]">
                    Сүрөт жүктөлбөсө, буйрутма суммасына жараша автоматтык QR код түзүлөт.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors cursor-pointer"
              >
                {savingSettings
                  ? 'Сакталууда...'
                  : settingsSaved
                    ? 'Сакталды!'
                    : 'Төлөм жана SMS маалыматтарын сактоо'}
              </button>
            </form>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <p className="text-sm text-[#6B6560] py-10 text-center border border-dashed border-[#E8E4DF] rounded-xl">
                  Азырынча буйрутмалар түшө элек.
                </p>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-xl border border-[#E8E4DF] bg-[#FAF9F7] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                          Буйрутма #{order.orderNumber}
                        </span>
                        <p className="text-xs text-[#6B6560]">
                          {order.customerName} · {order.customerPhone}
                        </p>
                      </div>
                      <select
                        value={order.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(order.id, e.target.value as Order['status'])
                        }
                        className="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#E8E4DF] rounded-lg"
                      >
                        <option value="pending">Төлөм күтүүдө</option>
                        <option value="paid">Төлөндү</option>
                        <option value="preparing">Даярдалууда</option>
                        <option value="completed">Жеткирилди</option>
                      </select>
                    </div>
                    <div className="text-xs text-[#57534E] space-y-1 border-t border-[#E8E4DF] pt-2.5">
                      {order.items.map((item) => (
                        <div key={item.productId} className="flex justify-between">
                          <span>
                            {item.name} × {item.quantity}
                          </span>
                          <span className="tabular-nums">
                            {formatSom(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E8E4DF] text-xs">
                      <span className="text-[#6B6560]">
                        {order.paymentMethod === 'qr' ? 'QR код' : 'Номерге которуу'} ·{' '}
                        {order.deliveryAddress}
                      </span>
                      <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                        {formatSom(order.totalAmount)}
                      </span>
                    </div>
                    {order.smsMessage && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8E4DF]">
                        <span className="text-[11px] text-[#6B6560]">
                          {order.smsStatus === 'sent_gateway'
                            ? `SMS жөнөтүлдү (${order.smsTargetPhone || paymentSettings.phoneNumber})`
                            : `SMS билдирүү даяр (${order.smsTargetPhone || paymentSettings.phoneNumber})`}
                        </span>
                        <a
                          href={`sms:${(order.smsTargetPhone || paymentSettings.phoneNumber).replace(/[^\d+]/g, '')}?body=${encodeURIComponent(order.smsMessage)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#6D213C] bg-white border border-[#E8E4DF] hover:border-[#6D213C] rounded-md transition-colors"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>SMS жөнөтүү</span>
                        </a>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
