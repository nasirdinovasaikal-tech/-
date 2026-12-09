import {Minus, Pencil, Plus, Trash2} from 'lucide-react';
import type {Product} from '../types.ts';
import {ProductImage} from './ProductImage.tsx';

interface ProductCardProps {
  product: Product;
  cartQuantity: number;
  manageMode: boolean;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function formatSom(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} сом`;
}

export function ProductCard({
  product,
  cartQuantity,
  manageMode,
  onSelect,
  onAddToCart,
  onUpdateQuantity,
  onEdit,
  onDelete,
}: ProductCardProps) {
  return (
    <article className="group flex flex-col bg-white border border-[#E6E0D8] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[#D6CEC2]">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full bg-[#F4F0EA] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D213C]"
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          category={product.category}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="flex flex-col flex-1 p-3.5 sm:p-5">
        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#6B6560] truncate">
          <span className="truncate">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{product.weight}</span>
          {product.tag && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#6D213C] font-medium shrink-0">{product.tag}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D213C]"
        >
          <h3 className="text-sm sm:text-base font-semibold text-[#1C1917] group-hover:text-[#6D213C] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </button>

        <p className="mt-1 text-xs sm:text-sm text-[#57534E] leading-relaxed line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-4 pt-3.5 border-t border-[#F2EDE6] flex items-center justify-between gap-2">
          <span className="text-sm sm:text-[15px] font-semibold text-[#1C1917] tabular-nums whitespace-nowrap">
            {formatSom(product.price)}
          </span>

          {manageMode ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(product)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3F1EE] hover:bg-[#E8E4DF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={`${product.name} өзгөртүү`}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Өзгөртүү</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(product)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={`${product.name} өчүрүү`}
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Өчүрүү</span>
              </button>
            </div>
          ) : cartQuantity > 0 ? (
            <div className="inline-flex items-center gap-0.5 bg-[#F3F1EE] rounded-lg p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity - 1)}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-md text-[#1C1917] hover:bg-white transition-colors cursor-pointer"
                aria-label="Санын азайтуу"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-xs sm:text-sm font-semibold tabular-nums text-[#1C1917]">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity + 1)}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-md text-[#1C1917] hover:bg-white transition-colors cursor-pointer"
                aria-label="Санын көбөйтүү"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-[#1C1917] hover:bg-[#6D213C] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D213C]"
            >
              Себетке
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
