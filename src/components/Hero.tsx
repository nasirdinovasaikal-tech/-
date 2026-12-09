import {ArrowRight} from 'lucide-react';
import {motion} from 'motion/react';

export function Hero() {
  return (
    <section className="border-b border-[#E6E0D8] bg-gradient-to-b from-[#FAF9F7] via-[#F8F5F0] to-[#FAF9F7]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-8 lg:pt-14 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <motion.div
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
            className="lg:col-span-5 flex flex-col justify-center"
          >
            <p className="text-xs sm:text-sm text-[#786B5E] tracking-wide mb-3.5">
              Автордук кондитердик үй · Күн сайын жаңы бышырылат
            </p>
            <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-[#1C1917] text-balance">
              Майрамга көрк берген <span className="italic font-medium text-[#6D213C]">табигый</span> таттуулар
            </h1>
            <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[#57534E] max-w-lg">
              Табигый каймак май, тоо балы жана бельгиялык шоколаддан кол эмгеги менен
              жасалган торттор, булочкалар, пирогдор, кекстер жана ысык боорсоктор. QR же
              телефон номер аркылуу ыкчам төлөм.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6D213C] hover:bg-[#54172D] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D213C]"
              >
                <span>Каталогду көрүү</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#payment-info"
                className="text-sm font-medium text-[#1C1917] hover:text-[#6D213C] underline underline-offset-4 decoration-[#C8A97E] hover:decoration-[#6D213C] transition-colors whitespace-nowrap shrink-0"
              >
                Төлөм шарттары
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{opacity: 0, scale: 0.99}}
            animate={{opacity: 1, scale: 1}}
            transition={{duration: 0.4, ease: [0.16, 1, 0.3, 1]}}
            className="lg:col-span-7"
          >
            <div className="relative w-full h-[270px] sm:h-[360px] lg:h-full lg:min-h-[430px] rounded-2xl overflow-hidden bg-[#EFECE6] border border-[#E6E0D8] shadow-sm">
              <img
                src="/src/assets/images/hero_tatyna_patisserie_1796658267864.jpg"
                alt="Татынанын таттуулары — мөмөлүү торт, шоколад тарты жана француз макаронстору"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E6E0D8] grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 text-xs sm:text-sm text-[#57534E]">
          <div className="flex items-baseline justify-between sm:justify-start sm:gap-3">
            <span className="font-mono text-xs text-[#9C7B4F]">01</span>
            <span className="font-medium text-[#1C1917]">82.5% табигый каймак май жана тоо балы</span>
          </div>
          <div className="flex items-baseline justify-between sm:justify-start sm:gap-3">
            <span className="font-mono text-xs text-[#9C7B4F]">02</span>
            <span className="font-medium text-[#1C1917]">QR код жана номерге которуу менен төлөм</span>
          </div>
          <div className="flex items-baseline justify-between sm:justify-start sm:gap-3">
            <span className="font-mono text-xs text-[#9C7B4F]">03</span>
            <span className="font-medium text-[#1C1917]">Буйрутма берген күнү дарекке жеткирүү</span>
          </div>
        </div>
      </div>
    </section>
  );
}
