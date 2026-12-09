import {ShoppingBag} from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenOwner: () => void;
}

export function Header({cartCount, onOpenCart, onOpenOwner}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E8E4DF]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#"
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
        >
          Татынанын таттуулары
        </a>

        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]"
          aria-label="Негизги навигация"
        >
          <a
            href="#catalog"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Каталог
          </a>
          <a
            href="#craftsmanship"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Тарыхыбыз
          </a>
          <a
            href="#payment-info"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Төлөм жана жеткирүү
          </a>
          <button
            type="button"
            onClick={onOpenOwner}
            className="hover:text-[#6D213C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Башкаруу
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6D213C] hover:bg-[#54172D] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D213C]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Себет</span>
            <span className="tabular-nums font-mono text-xs opacity-90">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
