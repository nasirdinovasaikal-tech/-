import {Check, Copy, Minus, Plus, QrCode, Smartphone, Trash2, X} from 'lucide-react';
import QRCode from 'qrcode';
import {useEffect, useState} from 'react';
import type {CartItem, Order, PaymentMethod, PaymentSettings} from '../types.ts';
import {formatSom} from './ProductCard.tsx';
import {ProductImage} from './ProductImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  paymentSettings: PaymentSettings;
  onClose: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
}

export function CartDrawer({
  open,
  items,
  paymentSettings,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'receipt'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [comment, setComment] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qr');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const totalAmount = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (items.length === 0 && step === 'checkout') {
      setStep('cart');
    }
  }, [open, items.length, step]);

  useEffect(() => {
    if (paymentSettings.customQrImage) {
      setQrDataUrl('');
      return;
    }
    const cleanPhone = paymentSettings.phoneNumber.replace(/[^\d+]/g, '');
    const payload = `ELQR|PAY|MERCHANT=Tatynanyn Tattuulary|PHONE=${cleanPhone}|AMOUNT=${totalAmount}|CURRENCY=KGS`;
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: {
        dark: '#1C1917',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [totalAmount, paymentSettings.phoneNumber, paymentSettings.customQrImage]);

  if (!open) {
    return null;
  }

  async function handleCopyPhone() {
    try {
      await navigator.clipboard.writeText(paymentSettings.phoneNumber);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      setCopiedPhone(false);
    }
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Аты-жөнүңүздү жана телефон номериңизди жазыңыз.');
      return;
    }
    if (deliveryType === 'delivery' && !deliveryAddress.trim()) {
      setError('Жеткирүү дарегин жазыңыз.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          deliveryType,
          deliveryAddress: deliveryAddress.trim(),
          paymentMethod,
          comment: comment.trim() || undefined,
          items: items.map((i) => ({
            productId: i.product.id,
            name: i.product.name,
            price: i.product.price,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Буйрутманы жөнөтүүдө ката кетти.');
        return;
      }
      setConfirmedOrder(data as Order);
      onOrderCreated(data as Order);
      onClearCart();
      setStep('receipt');
    } catch {
      setError('Сервер менен байланыш үзүлдү. Кайра аракет кылыңыз.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCloseDrawer() {
    if (step === 'receipt') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={handleCloseDrawer}
      role="dialog"
      aria-modal="true"
      aria-label="Себет жана төлөм"
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E8E4DF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E8E4DF] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1C1917]">
              {step === 'cart' && 'Сиздин себетиңиз'}
              {step === 'checkout' && 'Буйрутма жана төлөм'}
              {step === 'receipt' && 'Буйрутма кабыл алынды'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EE] transition-colors cursor-pointer"
            aria-label="Жабуу"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-base font-medium text-[#1C1917]">Себетиңиз азырынча бош</p>
                  <p className="mt-1.5 text-sm text-[#6B6560]">
                    Каталогдон жаккан таттууларды тандап кошуңуз.
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors cursor-pointer"
                  >
                    Каталогго өтүү
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#F0ECE6]">
                  {items.map(({product, quantity}) => (
                    <div key={product.id} className="py-4 flex gap-4">
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F3F1EE] shrink-0">
                        <ProductImage src={product.image} alt={product.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#1C1917] truncate">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            className="p-1 text-[#6B6560] hover:text-red-700 transition-colors cursor-pointer"
                            aria-label={`${product.name} өчүрүү`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#6B6560] mt-0.5">{product.weight}</p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center gap-1 bg-[#F3F1EE] rounded-md p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center rounded text-[#1C1917] hover:bg-white cursor-pointer"
                              aria-label="Азайтуу"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center rounded text-[#1C1917] hover:bg-white cursor-pointer"
                              aria-label="Көбөйтүү"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                            {formatSom(product.price * quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Аты-жөнүңүз *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Мисалы: Айгерим Нурланова"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Телефон номериңиз (WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+996 555 000 000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Алуу ыкмасы
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3F1EE] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('delivery')}
                    className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      deliveryType === 'delivery'
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Жеткирип берүү
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('pickup')}
                    className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      deliveryType === 'pickup'
                        ? 'bg-white text-[#1C1917] shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Өзү алып кетүү
                  </button>
                </div>
              </div>

              {deliveryType === 'delivery' && (
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                    Жеткирүү дареги *
                  </label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Көчөсү, үй №, батир"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                  />
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-[#57534E] mb-2">
                  Төлөм түрүн тандаңыз
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qr')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      paymentMethod === 'qr'
                        ? 'border-[#6D213C] bg-[#6D213C]/5 text-[#6D213C]'
                        : 'border-[#E8E4DF] bg-white text-[#57534E] hover:border-[#D6D0C8]'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR код аркылуу</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('phone')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      paymentMethod === 'phone'
                        ? 'border-[#6D213C] bg-[#6D213C]/5 text-[#6D213C]'
                        : 'border-[#E8E4DF] bg-white text-[#57534E] hover:border-[#D6D0C8]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Номерге которуу</span>
                  </button>
                </div>

                <div className="mt-3 p-4 rounded-xl bg-[#FAF9F7] border border-[#E8E4DF]">
                  {paymentMethod === 'qr' ? (
                    <div className="flex flex-col items-center text-center">
                      <p className="text-xs font-medium text-[#57534E]">
                        {paymentSettings.bankNames}
                      </p>
                      <div className="mt-3 p-3 bg-white rounded-xl border border-[#E8E4DF]">
                        {paymentSettings.customQrImage ? (
                          <img
                            src={paymentSettings.customQrImage}
                            alt="Төлөм QR коду"
                            className="w-44 h-44 object-contain"
                          />
                        ) : qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt="Төлөм QR коду"
                            className="w-44 h-44 object-contain"
                          />
                        ) : (
                          <div className="w-44 h-44 flex items-center justify-center text-xs text-[#6B6560]">
                            QR даярдалууда...
                          </div>
                        )}
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#1C1917] tabular-nums">
                        Төлөнүүчү сумма: {formatSom(totalAmount)}
                      </p>
                      <p className="mt-1 text-xs text-[#6B6560]">
                        {paymentSettings.qrNote ||
                          'Банк тиркемеси аркылуу QR кодду сканерлеп төлөңүз'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-[#6B6560]">{paymentSettings.bankNames}</p>
                      <div className="mt-2 flex items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-lg border border-[#E8E4DF]">
                        <span className="font-mono text-base font-semibold text-[#1C1917] tabular-nums">
                          {paymentSettings.phoneNumber}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyPhone}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6D213C] bg-[#6D213C]/10 hover:bg-[#6D213C]/15 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {copiedPhone ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Көчүрүлдү</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Көчүрүү</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs text-[#57534E]">
                        <span>Алуучу: {paymentSettings.recipientName}</span>
                        <span className="font-semibold text-[#1C1917] tabular-nums">
                          {formatSom(totalAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Кошумча пикир (каалоо боюнча)
                </label>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Торттун бетине жазуу же жеткирүү убактысы..."
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E8E4DF] rounded-lg focus:outline-none focus:border-[#6D213C]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}
            </form>
          )}

          {step === 'receipt' && confirmedOrder && (
            <div className="space-y-6 py-2">
              <div className="p-5 rounded-xl bg-[#FAF9F7] border border-[#E8E4DF]">
                <p className="text-xs text-[#6B6560]">
                  Буйрутма #{confirmedOrder.orderNumber} · Кабыл алынды
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#1C1917]">
                  Рахмат, {confirmedOrder.customerName}!
                </h3>
                <p className="mt-2 text-sm text-[#57534E]">
                  Биздин кондитер сиз менен{' '}
                  <span className="font-mono text-[#1C1917]">{confirmedOrder.customerPhone}</span>{' '}
                  номери аркылуу жакын арада байланышат.
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#6B6560] mb-2.5">Буйрутма тизмеси</h4>
                <div className="divide-y divide-[#F0ECE6] border-y border-[#E8E4DF]">
                  {confirmedOrder.items.map((item) => (
                    <div
                      key={item.productId}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="text-[#1C1917]">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-medium tabular-nums text-[#1C1917]">
                        {formatSom(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-sm font-semibold text-[#1C1917]">
                  <span>Жалпы сумма</span>
                  <span className="tabular-nums">{formatSom(confirmedOrder.totalAmount)}</span>
                </div>
              </div>

              <div className="text-xs text-[#57534E] space-y-1.5">
                <p>
                  <span className="font-medium text-[#1C1917]">Төлөм түрү:</span>{' '}
                  {confirmedOrder.paymentMethod === 'qr'
                    ? 'QR код аркылуу'
                    : `Номер аркылуу которуу (${paymentSettings.phoneNumber})`}
                </p>
                <p>
                  <span className="font-medium text-[#1C1917]">Дареги:</span>{' '}
                  {confirmedOrder.deliveryAddress}
                </p>
                <p>
                  <span className="font-medium text-[#1C1917]">Телефонго билдирүү:</span>{' '}
                  {confirmedOrder.smsStatus === 'sent_gateway'
                    ? `Автоматтык SMS ${confirmedOrder.smsTargetPhone || paymentSettings.phoneNumber} номерине жөнөтүлдү`
                    : `Дүкөн ээсинин номерине (${confirmedOrder.smsTargetPhone || paymentSettings.phoneNumber}) буйрутма билдирүүсү түштү`}
                </p>
              </div>

              {confirmedOrder.smsMessage && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <a
                    href={`sms:${(confirmedOrder.smsTargetPhone || paymentSettings.phoneNumber).replace(/[^\d+]/g, '')}?body=${encodeURIComponent(confirmedOrder.smsMessage)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#6D213C] bg-[#6D213C]/10 hover:bg-[#6D213C]/15 rounded-lg transition-colors"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>SMS аркылуу тастыктоо</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E8E4DF] bg-[#FAF9F7]">
          {step === 'cart' && items.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#57534E]">Жалпы сумма</span>
                <span className="text-lg font-semibold text-[#1C1917] tabular-nums">
                  {formatSom(totalAmount)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors cursor-pointer"
              >
                Төлөмгө өтүү
              </button>
            </div>
          )}

          {step === 'checkout' && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="px-4 py-3 text-sm font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E8E4DF] rounded-lg transition-colors cursor-pointer"
              >
                Артка
              </button>
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Жөнөтүлүүдө...'
                  : `Буйрутманы тастыктоо · ${formatSom(totalAmount)}`}
              </button>
            </div>
          )}

          {step === 'receipt' && (
            <button
              type="button"
              onClick={handleCloseDrawer}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#1C1917] hover:bg-[#6D213C] rounded-lg transition-colors cursor-pointer"
            >
              Дүкөнгө кайтуу
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
