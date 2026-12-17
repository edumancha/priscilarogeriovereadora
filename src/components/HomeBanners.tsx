import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useBanners, type Banner } from "@/hooks/useBanners";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 6000;
/** Abaixo desta largura o site usa a imagem "mobile" do banner */
const MOBILE_QUERY = "(max-width: 767px)";

function BannerImage({ banner, priority }: { banner: Banner; priority: boolean }) {
  const img = (
    <picture>
      <source media={MOBILE_QUERY} srcSet={banner.image_mobile_url} />
      <img
        src={banner.image_desktop_url}
        alt={banner.title}
        className="block h-auto w-full select-none"
        loading={priority ? "eager" : "lazy"}
        // @ts-expect-error atributo ainda não tipado no React 18
        fetchpriority={priority ? "high" : "auto"}
        draggable={false}
      />
    </picture>
  );

  if (!banner.link_url) return img;

  return banner.link_url.startsWith("/") ? (
    <Link to={banner.link_url} aria-label={banner.title}>{img}</Link>
  ) : (
    <a href={banner.link_url} target="_blank" rel="noopener noreferrer" aria-label={banner.title}>{img}</a>
  );
}

export function HomeBanners() {
  const { data: banners = [] } = useBanners();
  const [emblaRef, embla] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const multiple = banners.length > 1;

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    onSelect();
    embla.on("select", onSelect).on("reInit", onSelect);
    return () => {
      embla.off("select", onSelect).off("reInit", onSelect);
    };
  }, [embla]);

  // Rolagem automática (pausa com o mouse em cima e respeita "reduzir movimento")
  useEffect(() => {
    if (!embla || !multiple || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => embla.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [embla, multiple, paused, selected]);

  const scrollTo = useCallback((i: number) => embla?.scrollTo(i), [embla]);

  if (banners.length === 0) return null;

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      className="relative bg-primary"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="overflow-hidden" ref={multiple ? emblaRef : undefined}>
        <div className="flex">
          {banners.map((banner, i) => (
            <div
              key={banner.id}
              className="min-w-0 shrink-0 grow-0 basis-full"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${banners.length}`}
            >
              <BannerImage banner={banner} priority={i === 0} />
            </div>
          ))}
        </div>
      </div>

      {multiple && (
        <>
          <button
            type="button"
            onClick={() => embla?.scrollPrev()}
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/30 p-2 text-white backdrop-blur-sm transition hover:bg-black/50 md:block"
            aria-label="Banner anterior"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => embla?.scrollNext()}
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/30 p-2 text-white backdrop-blur-sm transition hover:bg-black/50 md:block"
            aria-label="Próximo banner"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-black/25 px-3 py-1.5 backdrop-blur-sm">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => scrollTo(i)}
                className={cn("h-2 rounded-full bg-white transition-all", i === selected ? "w-6" : "w-2 opacity-60 hover:opacity-100")}
                aria-label={`Ir para o banner ${i + 1}`}
                aria-current={i === selected}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
