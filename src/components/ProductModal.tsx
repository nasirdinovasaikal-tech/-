import {Minus, Plus, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {Product} from '../types.ts';
import {formatSom} from './ProductCard.tsx';
import {ProductImage} from './ProductImage.tsx';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductModal({product, onClose, onAddToCart}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  if (!product) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-xl overflow-hidden shadow-xl border border-[#E8E4DF]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-lg bg-white/90 text-[#1C1917] hover:bg-[#F3F1EE] transition-colors cursor-pointer"
          aria-label="Жабуу"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-[4/3] md:aspect-auto md:h-full min-h-[260px] bg-[#F3F1EE]">
            <ProductImage src={product.image} alt={product.name} category={product.category} />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#6B6560]">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.weight}</span>
                {product.tag && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#6D213C] font-medium">{product.tag}</span>
                  </>
                )}
              </div>

              <h2
                id="product-modal-title"
                className="mt-2 font-display text-2xl font-semibold text-[#1C1917]"
              >
                {product.name}
              </h2>

              <p className="mt-3 text-lg font-semibold text-[#1C1917] tabular-nums">
                {formatSom(product.price)}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-[#57534E]">{product.description}</p>
            </div>

            <div className="mt-8 pt-5 border-t border-[#E8E4DF] flex items-center gap-3">
              <div className="inline-flex items-center gap-1 bg-[#F3F1EE] rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center rounded-md text-[#1C1917] hover:bg-white transition-colors cursor-pointer"
                  aria-label="Санын азайтуу"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-9 h-9 flex items-center justify-center rounded-md text-[#1C1917] hover:bg-white transition-colors cursor-pointer"
                  aria-label="Санын көбөйтүү"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, quantity);
                  setQuantity(1);
                  onClose();
                }}
                className="flex-1 py-2.5 px-5 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Себетке кошуу · {formatSom(product.price * quantity)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
