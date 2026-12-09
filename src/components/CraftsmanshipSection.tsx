import type {PaymentSettings} from '../types.ts';

interface CraftsmanshipSectionProps {
  paymentSettings: PaymentSettings;
}

export function CraftsmanshipSection({paymentSettings}: CraftsmanshipSectionProps) {
  return (
    <section id="craftsmanship" className="border-t border-[#E8E4DF] bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="max-w-xl mb-12">
          <p className="text-xs text-[#6B6560] tracking-wide mb-2">Татынанын таттуулары</p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] text-balance">
            Таза азыктар, ыңгайлуу төлөм жана өз убагында жеткирүү
          </h2>
        </div>

        <div id="payment-info" className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          <div>
            <h3 className="text-base font-semibold text-[#1C1917]">01. Табигый курам</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
              Ар бир торт жана пирожный маргаринсиз, жасалма даам бергичтерсиз — таза 82.5%
              каймак май, жаңы мөмө-жемиш жана бельгиялык шоколаддан даярдалат.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-[#1C1917]">
              02. QR жана Номер аркылуу төлөм
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
              Буйрутманы тариздөөдө QR кодду сканерлеп же{' '}
              <span className="font-mono text-[#1C1917]">{paymentSettings.phoneNumber}</span>{' '}
              номерине ({paymentSettings.bankNames}) которуу аркылуу оңой төлөй аласыз.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-[#1C1917]">03. Абайлап жеткирүү</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
              Даяр таттууларды атайын муздаткыч кутуда күн сайын 09:00дөн 21:00гө чейин
              дарегиңизге жеткиребиз. Кааласаңыз цехтен өзүңүз алып кете аласыз.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
