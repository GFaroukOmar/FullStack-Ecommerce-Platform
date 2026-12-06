import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Dumbbell,
  Search, ShieldCheck, Truck, Zap, X,
} from 'lucide-react';
import { publicGetProducts } from '../../../api';
import { transformDBProduct } from '../../../utils';
import type { PublicDatabaseProduct } from '../../../types';
import ProductCard from '../../ProductCard';
import NavBar from '../../NavBar';

/**
 * FLEXWEAR landing page replacement.
 * Retains the existing server product API, product transformer, ProductCard,
 * NavBar, and /shop + /product/:id routes. Lifestyle photography is male-only.
 */

const IMAGES = {
  hero: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=1500&q=88',
  secondary: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=85',
  editorial: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1800&q=88',
  detail: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=85',
};

const money = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);

const productImage = (product: PublicDatabaseProduct) =>
  (product.media_items?.find((media) => media.media_id === product.main_media_id) ??
    product.media_items?.[0])?.url ?? '';

const scrollTo = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const Photo = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return <div role="img" aria-label={alt} className={`bg-zinc-200 ${className}`} />;
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} />;
};

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-4 text-[11px] font-black uppercase tracking-[.24em] text-blue-600">{children}</p>
);

const Heading = ({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) => (
  <div className="max-w-2xl">
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 className="text-4xl font-black leading-[.94] tracking-[-.06em] text-zinc-950 sm:text-5xl lg:text-6xl">{title}</h2>
    <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-600 sm:text-base">{description}</p>
  </div>
);

/* HERO */

const Hero = ({ featured, loading }: { featured?: PublicDatabaseProduct; loading: boolean }) => {
  const navigate = useNavigate();
  return (
    <section id="home" className="relative overflow-hidden bg-[#f3f3f1]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(37,99,235,.10),transparent_35%)]" />
      <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-24 pt-14 sm:px-8 lg:min-h-[730px] lg:grid-cols-[.92fr_1.08fr] lg:px-12 lg:py-20">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white/80 px-4 py-2 text-[10px] font-black uppercase tracking-[.17em] text-zinc-700">
            <span className="h-2 w-2 rounded-full bg-blue-600" /> Training essentials · Built to move
          </div>
          <h1 className="text-[clamp(3.6rem,7.7vw,7.5rem)] font-black leading-[.84] tracking-[-.078em] text-zinc-950">
            BUILT FOR<br />THE <span className="text-blue-600">WORK.</span>
          </h1>
          <p className="mt-8 max-w-lg text-lg leading-8 text-zinc-600 sm:text-xl">
            Training gear for the days you show up, push harder, and do the work. Find your fit across the latest FLEXWEAR collection.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => navigate('/shop')} className="group inline-flex min-h-14 items-center justify-center gap-4 rounded-full bg-zinc-950 px-8 text-sm font-bold text-white transition hover:bg-blue-600">
              Shop collection <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
            <a href="#new-arrivals" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full border border-zinc-300 bg-white/60 px-8 text-sm font-bold text-zinc-900 transition hover:border-zinc-950">
              Explore new arrivals <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-zinc-300 pt-6">
            {[['01', 'Find your fit'], ['02', 'Choose your gear'], ['03', 'Get after it']].map(([n, label]) => (
              <div key={n}><span className="text-xs font-black tracking-widest text-blue-600">{n}</span><p className="mt-2 text-xs font-semibold text-zinc-700 sm:text-sm">{label}</p></div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[720px] lg:ml-auto">
          <div className="grid grid-cols-[1.12fr_.88fr] gap-3 sm:gap-5">
            <div className="relative min-h-[430px] overflow-hidden rounded-[2rem] bg-zinc-300 sm:min-h-[570px]">
              <Photo src={IMAGES.hero} alt="Male athlete training in a gym" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/5" />
              <div className="absolute bottom-7 left-6 text-white sm:bottom-9 sm:left-8">
                <p className="text-[10px] font-black uppercase tracking-[.24em] text-white/75">FLEXWEAR / Training series</p>
                <p className="mt-2 text-3xl font-black uppercase leading-none sm:text-4xl">No shortcuts.<br />Just work.</p>
              </div>
            </div>
            <div className="grid grid-rows-[1.12fr_.88fr] gap-3 sm:gap-5">
              <div className="relative min-h-[245px] overflow-hidden rounded-[2rem] bg-zinc-300">
                <Photo src={IMAGES.secondary} alt="Man lifting weights during a workout" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                <span className="absolute bottom-5 left-5 rounded-full border border-white/40 bg-black/25 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur">Performance gear</span>
              </div>
              <div className="flex flex-col justify-between rounded-[2rem] bg-blue-600 p-5 text-white sm:p-7">
                <div className="flex items-center justify-between"><Dumbbell className="h-7 w-7" /><span className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-100">The standard</span></div>
                <div><p className="text-4xl font-black leading-[.9] tracking-[-.06em] sm:text-5xl">MOVE<br />BETTER.</p><p className="mt-3 max-w-[180px] text-xs leading-5 text-blue-100">Gear for training, recovery, and everything in between.</p></div>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-7 left-4 right-4 z-10 sm:-bottom-8 sm:left-auto sm:right-7 sm:w-[330px]">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_20px_60px_rgba(0,0,0,.16)]">
              {loading ? <div className="flex animate-pulse items-center gap-4"><div className="h-16 w-16 rounded-xl bg-zinc-200" /><div className="flex-1 space-y-2"><div className="h-3 w-20 rounded bg-zinc-200" /><div className="h-4 w-32 rounded bg-zinc-200" /></div></div> :
                featured ? <button onClick={() => navigate(`/product/${featured.product_id}`)} className="flex w-full items-center gap-4 text-left">
                  <Photo src={productImage(featured)} alt={featured.product_name} className="h-16 w-16 shrink-0 rounded-xl bg-zinc-100 object-cover" />
                  <span className="min-w-0 flex-1"><span className="block text-[10px] font-black uppercase tracking-widest text-blue-600">Featured product</span><span className="mt-1 block truncate text-sm font-bold text-zinc-950">{featured.product_name}</span><span className="mt-1 block text-sm text-zinc-600">{money(featured.discount_price ?? featured.price)}</span></span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white"><ArrowRight className="h-4 w-4" /></span>
                </button> : <p className="text-sm text-zinc-600">Explore the collection to find your next training essential.</p>}
            </div>
          </div>
        </div>
      </div>
      <div className="h-2 bg-blue-600" />
    </section>
  );
};

/* BENEFITS STRIP */

const Benefits = () => {
  const items = [
    { icon: Truck, label: 'Shipping options at checkout' },
    { icon: ShieldCheck, label: 'Secure checkout' },
    { icon: Zap, label: 'Easy product discovery' },
    { icon: Check, label: 'A fit for your routine' },
  ];
  return <section className="bg-zinc-950 text-white"><div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-5 px-5 py-7 sm:px-8 md:grid-cols-4 lg:px-12">
    {items.map(({ icon: Icon, label }) => <div key={label} className="flex items-center justify-center gap-3 sm:justify-start"><Icon className="h-5 w-5 shrink-0 text-blue-400" /><span className="text-center text-xs font-semibold tracking-wide text-zinc-200 sm:text-left sm:text-sm">{label}</span></div>)}
  </div></section>;
};

/* CATEGORY TILES — derived from actual API products/categories */

const Categories = ({ products, loading, onSelect }: { products: PublicDatabaseProduct[]; loading: boolean; onSelect: (value: string) => void }) => {
  const categories = useMemo(() => {
    const map = new Map<string, { count: number; image: string }>();
    products.forEach((p) => p.categories?.forEach((c) => {
      const current = map.get(c.category_name) ?? { count: 0, image: '' };
      map.set(c.category_name, { count: current.count + 1, image: current.image || productImage(p) });
    }));
    return Array.from(map.entries()).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.count - a.count).slice(0, 4);
  }, [products]);
  if (!loading && categories.length === 0) return null;

  return <section className="bg-white py-20 sm:py-28"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
    <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end"><Heading eyebrow="Find your lane" title="GEAR UP YOUR WAY." description="Start with what you need. Explore the categories and find the pieces that fit your training." /><span className="hidden text-xs font-bold uppercase tracking-[.2em] text-zinc-400 md:block">Explore categories ↘</span></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
      {loading ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[.82] animate-pulse rounded-3xl bg-zinc-100" />) :
        categories.map((category, i) => <button key={category.name} onClick={() => { onSelect(category.name); scrollTo('products'); }} className={`group relative aspect-[.82] overflow-hidden rounded-3xl bg-zinc-200 text-left ${i === 0 ? 'md:translate-y-5' : ''}`}>
          <Photo src={category.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white sm:p-6"><div><h3 className="text-xl font-black uppercase leading-tight sm:text-2xl">{category.name}</h3><p className="mt-1 text-xs text-white/75">{category.count} {category.count === 1 ? 'product' : 'products'}</p></div><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950 transition group-hover:bg-blue-600 group-hover:text-white"><ArrowRight className="h-4 w-4" /></span></div>
        </button>)}
    </div>
  </div></section>;
};

/* LIVE PRODUCT CAROUSEL */

/* LIVE PRODUCT CAROUSEL */

const ProductRail = ({ id, eyebrow, title, description, products, loading, tone = 'light', badge }: {
  id: string; eyebrow: string; title: string; description: string; products: PublicDatabaseProduct[];
  loading: boolean; tone?: 'light' | 'dark'; badge?: string;
}) => {
  const navigate = useNavigate();
  const rail = useRef<HTMLDivElement>(null);
  const move = (direction: -1 | 1) => rail.current?.scrollBy({ left: direction * (rail.current.clientWidth * .82), behavior: 'smooth' });
  if (!loading && products.length === 0) return null;
  const dark = tone === 'dark';

  /**
   * When the section is dark, ProductCard's hardcoded text-gray-900 / text-gray-600
   * classes become unreadable. We can't touch ProductCard's stylesheet here, so we
   * scope inline overrides to every descendant of this wrapper using !important.
   * Only color / border-color are overridden — nothing else about the card changes.
   */
  const darkCardOverrides: React.CSSProperties | undefined = dark
    ? {
        // force all text to white-ish
        ['--pc-text' as any]: '#ffffff',
      }
    : undefined;

  return <section id={id} className={`${dark ? 'bg-zinc-950 text-white' : 'bg-[#f3f3f1] text-zinc-950'} overflow-hidden py-20 sm:py-28`}>
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
      <div className="mb-10 flex items-end justify-between gap-6"><div className="max-w-2xl"><Eyebrow>{eyebrow}</Eyebrow><div className="flex flex-wrap items-center gap-3"><h2 className={`text-4xl font-black leading-none tracking-[-.06em] sm:text-5xl lg:text-6xl ${dark ? 'text-white' : 'text-zinc-950'}`}>{title}</h2>{badge && <span className="rounded-full bg-blue-600 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white">{badge}</span>}</div><p className={`mt-4 max-w-lg text-sm leading-6 ${dark ? 'text-zinc-300' : 'text-zinc-600'}`}>{description}</p></div>
        <div className="hidden shrink-0 items-center gap-2 sm:flex"><button onClick={() => navigate('/shop')} className={`mr-3 text-xs font-bold uppercase tracking-widest underline-offset-4 hover:underline ${dark ? 'text-white' : 'text-zinc-950'}`}>View all</button>{([-1, 1] as const).map((d) => <button key={d} onClick={() => move(d)} aria-label={d < 0 ? 'Scroll products left' : 'Scroll products right'} className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${dark ? 'border-white/30 bg-white/10 text-white hover:bg-white hover:text-zinc-950' : 'border-zinc-300 bg-white text-zinc-950 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white'}`}>{d < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}</button>)}</div>
      </div>
      <div ref={rail} className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
        {loading ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="w-[74vw] max-w-[310px] shrink-0 snap-start sm:w-[280px]"><div className={`aspect-[4/5] animate-pulse rounded-2xl ${dark ? 'bg-zinc-800' : 'bg-zinc-200'}`} /><div className={`mt-4 h-4 w-2/3 animate-pulse rounded ${dark ? 'bg-zinc-800' : 'bg-zinc-200'}`} /></div>) :
          products.map((product) => (
            <div
              key={product.product_id}
              className="w-[74vw] max-w-[310px] shrink-0 snap-start sm:w-[280px]"
              style={darkCardOverrides}
            >
              {dark && (
                <style>{`
                  /* Scoped overrides for ProductCard inside the dark rail only.
                     Targets only text/border colors, leaves layout untouched. */
                  #${id} .product-card-rail-dark .product-card-1 h3,
                  #${id} .product-card-rail-dark .product-card-1 h3 * {
                    color: #ffffff !important;
                  }
                  #${id} .product-card-rail-dark .product-card-1 p,
                  #${id} .product-card-rail-dark .product-card-1 span,
                  #${id} .product-card-rail-dark .product-card-1 .pricing-container p {
                    color: #e4e4e7 !important;
                  }
                  #${id} .product-card-rail-dark .product-card-1 .pricing-container p:first-child,
                  #${id} .product-card-rail-dark .product-card-1 .pricing-container span:first-child {
                    color: #ffffff !important;
                  }
                  #${id} .product-card-rail-dark .product-card-1 .pricing-container .line-through,
                  #${id} .product-card-rail-dark .product-card-1 .pricing-container span.line-through {
                    color: #a1a1aa !important;
                  }
                  #${id} .product-card-rail-dark .product-card-1 .lower-body,
                  #${id} .product-card-rail-dark .product-card-1 .lower-body * {
                    color: #ffffff;
                  }
                  /* Stars: keep yellow, just make empty stars darker */
                  #${id} .product-card-rail-dark .product-card-1 .text-gray-300 {
                    color: #3f3f46 !important;
                  }
                  #${id} .product-card-rail-dark .product-card-1 .text-gray-600 {
                    color: #a1a1aa !important;
                  }
                  /* Wishlist heart default icon on dark bg */
                  #${id} .product-card-rail-dark .product-card-1 .text-gray-600 svg {
                    color: #a1a1aa !important;
                  }
                `}</style>
              )}
              <div className={dark ? 'product-card-rail-dark' : ''}>
                <ProductCard product={transformDBProduct(product)} />
              </div>
            </div>
          ))}
      </div>
    </div>
  </section>;
};
/* FILTERABLE PRODUCT GRID */

const ProductGrid = ({ products, loading, error, onRetry, selected, setSelected }: {
  products: PublicDatabaseProduct[]; loading: boolean; error: boolean; onRetry: () => void;
  selected: string; setSelected: (value: string) => void;
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const categories = useMemo(() => {
    const names = new Set<string>();
    products.forEach((p) => p.categories?.forEach((c) => names.add(c.category_name)));
    return ['All', ...Array.from(names)];
  }, [products]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const categoryMatch = selected === 'All' || p.categories?.some((c) => c.category_name === selected);
      const searchMatch = !q || p.product_name.toLowerCase().includes(q) || p.categories?.some((c) => c.category_name.toLowerCase().includes(q));
      return categoryMatch && searchMatch;
    }).slice(0, 9);
  }, [products, query, selected]);

  return <section id="products" className="bg-white py-20 sm:py-28"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
    <div className="flex flex-col justify-between gap-7 border-b border-zinc-200 pb-8 lg:flex-row lg:items-end"><Heading eyebrow="The collection" title="YOUR NEXT GO-TO." description="Browse the range and use the category filters or search to narrow things down." />
      <div className="w-full lg:max-w-xs"><label htmlFor="home-product-search" className="mb-2 block text-[10px] font-black uppercase tracking-[.18em] text-zinc-500">Find a product</label><div className="flex h-12 items-center gap-3 rounded-full border border-zinc-300 px-4 focus-within:border-blue-600"><Search className="h-4 w-4 text-zinc-500" /><input id="home-product-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the collection" className="w-full bg-transparent text-sm text-zinc-950 outline-none placeholder:text-zinc-400" />{query && <button onClick={() => setQuery('')} aria-label="Clear search" className="text-zinc-400 hover:text-zinc-950"><X className="h-4 w-4" /></button>}</div></div>
    </div>
    {categories.length > 1 && <div className="mt-7 flex gap-2 overflow-x-auto pb-2">{categories.map((c) => <button key={c} onClick={() => setSelected(c)} aria-pressed={selected === c} className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-bold transition ${selected === c ? 'bg-zinc-950 text-white' : 'border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-950 hover:text-zinc-950'}`}>{c}</button>)}</div>}
    <div className="mt-8">
      {error ? <div className="rounded-3xl border border-dashed border-zinc-300 bg-[#f3f3f1] px-6 py-16 text-center"><h3 className="text-xl font-black text-zinc-950">Products couldn't load.</h3><p className="mt-2 text-sm text-zinc-600">Check your connection and try again.</p><button onClick={onRetry} className="mt-6 rounded-full bg-zinc-950 px-7 py-3 text-sm font-bold text-white hover:bg-blue-600">Try again</button></div> :
      loading ? <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="animate-pulse"><div className="aspect-[4/5] rounded-2xl bg-zinc-100" /><div className="mt-4 h-4 w-2/3 rounded bg-zinc-100" /></div>)}</div> :
      visible.length === 0 ? <div className="rounded-3xl border border-dashed border-zinc-300 bg-[#f3f3f1] px-6 py-16 text-center"><h3 className="text-xl font-black text-zinc-950">No matching products.</h3><p className="mt-2 text-sm text-zinc-600">Try another search or category.</p><button onClick={() => { setQuery(''); setSelected('All'); }} className="mt-5 text-sm font-bold text-blue-600 underline underline-offset-4">Reset filters</button></div> :
      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{visible.map((p) => <ProductCard key={p.product_id} product={transformDBProduct(p)} />)}</div>}
    </div>
    <div className="mt-12 flex justify-center"><button onClick={() => navigate('/shop')} className="group inline-flex items-center gap-4 rounded-full border border-zinc-950 px-8 py-4 text-sm font-bold text-zinc-950 transition hover:bg-zinc-950 hover:text-white">Explore the full store <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></button></div>
  </div></section>;
};

/* EDITORIAL BANNER */

const Editorial = () => {
  const navigate = useNavigate();
  return <section className="bg-zinc-950 py-5 sm:py-8"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
    <div className="relative min-h-[560px] overflow-hidden rounded-[2rem] bg-zinc-800 sm:min-h-[650px]">
      <Photo src={IMAGES.editorial} alt="Strength training gym environment" className="absolute inset-0 h-full w-full object-cover opacity-65" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/10" />
      <div className="relative flex min-h-[560px] max-w-2xl flex-col justify-center p-8 text-white sm:min-h-[650px] sm:p-14 lg:p-20">
        <Eyebrow>Made for the session</Eyebrow><h2 className="text-5xl font-black uppercase leading-[.9] tracking-[-.065em] sm:text-7xl">SHOW UP.<br />PUT IN<br />THE WORK.</h2>
        <p className="mt-7 max-w-md text-base leading-7 text-zinc-200">From warm-up to the final rep, build your rotation with training essentials that work as hard as you do.</p>
        <button onClick={() => navigate('/shop')} className="mt-9 inline-flex min-h-14 w-fit items-center gap-5 rounded-full bg-white px-8 text-sm font-black text-zinc-950 transition hover:bg-blue-600 hover:text-white">Shop FLEXWEAR <ArrowRight className="h-4 w-4" /></button>
      </div>
      <div className="absolute bottom-7 right-7 hidden rounded-2xl border border-white/25 bg-black/30 p-5 text-white backdrop-blur-md md:block"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/65">FLEXWEAR mindset</p><p className="mt-2 text-2xl font-black uppercase">Consistency wins.</p></div>
    </div>
  </div></section>;
};

/* BRAND VALUES */

const Values = () => {
  const values = [
    { n: '01', icon: Dumbbell, title: 'TRAIN WITH INTENT', text: 'Find pieces for the way you train, from strength sessions to everyday movement.' },
    { n: '02', icon: Zap, title: 'KEEP IT SIMPLE', text: 'A clear collection, useful product details, and a straightforward way to shop.' },
    { n: '03', icon: ShieldCheck, title: 'CHECK OUT WITH CONFIDENCE', text: 'Choose from the payment and delivery options available for your order at checkout.' },
  ];
  return <section id="features" className="bg-[#f3f3f1] py-20 sm:py-28"><div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:px-12">
    <div><Heading eyebrow="The FLEXWEAR approach" title="LESS NOISE. MORE FOCUS." description="Good gear should fit into your routine. Find what works, build your rotation, and get on with the session." /><div className="mt-8 overflow-hidden rounded-3xl bg-zinc-300"><Photo src={IMAGES.detail} alt="Male athlete preparing for a training session" className="h-[300px] w-full object-cover sm:h-[390px]" /></div></div>
    <div className="flex flex-col justify-center">{values.map(({ n, icon: Icon, title, text }) => <article key={n} className="grid grid-cols-[48px_1fr] gap-5 border-b border-zinc-300 py-8 first:pt-0 last:border-0"><span className="pt-1 text-xs font-black tracking-widest text-blue-600">{n}</span><div><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white"><Icon className="h-5 w-5" /></span><h3 className="text-lg font-black tracking-tight text-zinc-950 sm:text-xl">{title}</h3></div><p className="mt-4 max-w-lg text-sm leading-7 text-zinc-600">{text}</p></div></article>)}</div>
  </div></section>;
};

/* FINAL CTA + FOOTER */

const FinalCTA = () => {
  const navigate = useNavigate();
  return <section className="bg-blue-600 py-16 text-white sm:py-20"><div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-end lg:px-12"><div className="max-w-3xl"><p className="mb-4 text-xs font-black uppercase tracking-[.24em] text-blue-100">Your next session starts here</p><h2 className="text-5xl font-black uppercase leading-[.9] tracking-[-.06em] sm:text-7xl">FIND YOUR<br />TRAINING KIT.</h2></div><button onClick={() => navigate('/shop')} className="inline-flex min-h-14 w-fit items-center gap-5 rounded-full bg-zinc-950 px-8 text-sm font-bold text-white transition hover:bg-white hover:text-zinc-950">Shop all products <ArrowRight className="h-5 w-5" /></button></div></section>;
};

const Footer = () => {
  const navigate = useNavigate();
  return <footer className="bg-zinc-950 pb-8 pt-16 text-white"><div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
    <div className="grid gap-12 border-b border-white/15 pb-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_.7fr_.7fr]">
      <div><button onClick={() => scrollTo('home')} className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600"><Dumbbell className="h-5 w-5" /></span><span className="text-2xl font-black tracking-[-.05em]">FLEXWEAR</span></button><p className="mt-5 max-w-sm text-sm leading-7 text-zinc-400">Training essentials for men who put in the work. Find your fit and build your everyday training rotation.</p></div>
      <div><h3 className="text-xs font-black uppercase tracking-[.2em] text-zinc-400">Explore</h3><ul className="mt-5 space-y-4 text-sm text-zinc-300"><li><button onClick={() => navigate('/shop')} className="hover:text-blue-400">Shop all</button></li><li><a href="#new-arrivals" className="hover:text-blue-400">New arrivals</a></li><li><a href="#sale" className="hover:text-blue-400">Offers</a></li><li><a href="#products" className="hover:text-blue-400">Collection</a></li></ul></div>
      <div><h3 className="text-xs font-black uppercase tracking-[.2em] text-zinc-400">The brand</h3><ul className="mt-5 space-y-4 text-sm text-zinc-300"><li><a href="#features" className="hover:text-blue-400">Our approach</a></li><li><a href="#home" className="hover:text-blue-400">FLEXWEAR</a></li><li><button onClick={() => navigate('/shop')} className="hover:text-blue-400">Start shopping</button></li></ul></div>
    </div>
    <div className="flex flex-col justify-between gap-3 pt-7 text-xs text-zinc-500 sm:flex-row"><p>© {new Date().getFullYear()} FLEXWEAR. All rights reserved.</p><p>Built for the work.</p></div>
  </div></footer>;
};

/* PAGE */

const LandingPage: React.FC = () => {
  const [products, setProducts] = useState<PublicDatabaseProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const loadProducts = async () => {
    setLoading(true);
    setError(false);
    try {
      const result = await publicGetProducts();
      setProducts(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error('Unable to load FLEXWEAR products:', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadProducts(); }, []);

  const newest = useMemo(() => [...products].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '')).slice(0, 8), [products]);
  const discounted = useMemo(() => products.filter((p) => p.discount_price != null && Number(p.discount_price) < Number(p.price)).slice(0, 8), [products]);

  return <>
    <NavBar currentPage="home" />
    <main className="min-h-screen overflow-hidden bg-white">
      <Hero featured={newest[0]} loading={loading} />
      <Benefits />
      <Categories products={products} loading={loading} onSelect={setSelectedCategory} />
      <ProductRail id="new-arrivals" eyebrow="Fresh to the collection" title="JUST DROPPED." description="The latest products from the live FLEXWEAR catalogue." products={newest} loading={loading} />
      {discounted.length > 0 && <ProductRail id="sale" eyebrow="Selected offers" title="GOOD GEAR. BETTER VALUE." description="Browse products currently marked down in the catalogue." products={discounted} loading={false} tone="dark" badge="On sale" />}
      <ProductGrid products={products} loading={loading} error={error} onRetry={loadProducts} selected={selectedCategory} setSelected={setSelectedCategory} />
      <Editorial />
      <Values />
      <FinalCTA />
    </main>
    <Footer />
  </>;
};

export default LandingPage;
