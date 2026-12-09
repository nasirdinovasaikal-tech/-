import type {PaymentSettings} from '../types.ts';

interface FooterProps {
  paymentSettings: PaymentSettings;
  onOpenOwner: () => void;
}

export function Footer({paymentSettings, onOpenOwner}: FooterProps) {
  return (
    <footer className="border-t border-[#E8E4DF] bg-[#FAF9F7]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-display text-lg font-semibold text-[#1C1917]">
            Татынанын таттуулары
          </p>
          <p className="mt-1 text-xs text-[#6B6560]">
            © {new Date().getFullYear()} Татынанын таттуулары · Буйрутма номери:{' '}
            <span className="font-mono text-[#1C1917]">{paymentSettings.phoneNumber}</span>
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs text-[#57534E]">
          <a href="#catalog" className="hover:text-[#1C1917] transition-colors">
            Каталог
          </a>
          <a href="#payment-info" className="hover:text-[#1C1917] transition-colors">
            Төлөм түрлөрү
          </a>
          <button
            type="button"
            onClick={onOpenOwner}
            className="hover:text-[#6D213C] transition-colors cursor-pointer"
          >
            Товарларды башкаруу
          </button>
        </div>
      </div>
    </footer>
  );
}
