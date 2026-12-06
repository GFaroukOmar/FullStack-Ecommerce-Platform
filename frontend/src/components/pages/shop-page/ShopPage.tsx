import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Dispatch,
  SetStateAction,
} from "react";
import NavBar from "../../NavBar";
import RangeSlider from "react-range-slider-input";
import { FilterIcon, Grid2X2, Grid3X3 } from "../../Icons";
import { backendApiUrl, currency, transformDBProduct } from "../../../utils";
import { Category, Product, PublicDatabaseProduct } from "../../../types";
import { CategorySelector } from "../../CategoriesSelect";
import { ProgressSpinner } from "primereact/progressspinner";
import {
  publicGetProducts,
  publicGetFiltredProducts,
  getCategories,
} from "../../../api";
import ProductCard from "../../ProductCard";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import MyFooter from "../../MyFooter";

// ---------- Constants ----------
const HIGHEST_PRICE = 1000;
const INITIAL_PRICE_RANGE = { minPrice: 0, maxPrice: HIGHEST_PRICE };
const PAGE_SIZE = 10;

interface PriceRange {
  minPrice: number;
  maxPrice: number;
}

interface FilterParams {
  category_ids: number[];
  min_price: number;
  max_price: number;
}

// Transform ONCE — this is the expensive part, so we do it exactly once per API response
function transformAll(data: PublicDatabaseProduct[]): Product[] {
  const out: Product[] = new Array(data.length);
  for (let i = 0; i < data.length; i++) {
    out[i] = transformDBProduct(data[i]);
  }
  return out;
}

// ---------- Pagination (hooks ALWAYS called, no early return before useMemo) ----------

function buildPageList(currentPage: number, totalPages: number): (number | "...")[] {
  const maxVisible = 5;
  if (totalPages <= maxVisible) {
    const arr: number[] = [];
    for (let i = 1; i <= totalPages; i++) arr.push(i);
    return arr;
  }
  const pages: (number | "...")[] = [1];
  if (currentPage > 3) pages.push("...");
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (currentPage < totalPages - 2) pages.push("...");
  pages.push(totalPages);
  return pages;
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) => {
  // useMemo BEFORE any return — hooks order is stable
  const pageNumbers = useMemo(
    () => buildPageList(currentPage, totalPages),
    [currentPage, totalPages]
  );

  if (totalPages <= 1) return null;

  return (
    <div className="flex justify-center items-center gap-2 mt-12 flex-wrap">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="px-4 py-2 border border-black text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed hover:bg-black hover:text-white transition-colors"
      >
        PREV
      </button>
      {pageNumbers.map((p, i) =>
        p === "..." ? (
          <span key={`e-${i}`} className="px-2 text-black">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`w-10 h-10 border border-black text-sm font-medium transition-colors ${
              p === currentPage
                ? "bg-black text-white"
                : "bg-white text-black hover:bg-gray-100"
            }`}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="px-4 py-2 border border-black text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed hover:bg-black hover:text-white transition-colors"
      >
        NEXT
      </button>
    </div>
  );
};

// ---------- Small presentational pieces (no hooks, so no memo needed) ----------

const ShopHero = () => (
  <section className="bg-black py-16 lg:py-20">
    <div className="container mx-auto px-4 text-center text-white">
      <nav className="flex justify-center items-center space-x-3 text-sm mb-6">
        <a href="/" className="text-gray-400 hover:text-white transition-colors">
          Home
        </a>
        <span className="text-gray-600">/</span>
        <span className="text-white font-medium">Shop</span>
      </nav>
      <h1 className="text-4xl lg:text-5xl font-bold mb-4 tracking-tight">SHOP</h1>
      <p className="text-lg text-gray-300 max-w-2xl mx-auto">
        Discover our complete product collection
      </p>
    </div>
  </section>
);

const PriceFilter = ({
  priceRange,
  onPriceChange,
  highestPrice,
}: {
  priceRange: PriceRange;
  onPriceChange: (values: number[]) => void;
  highestPrice: number;
}) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <span className="text-sm font-medium text-black">PRICE RANGE</span>
      <span className="text-sm font-bold text-black">
        {priceRange.minPrice}
        {currency} - {priceRange.maxPrice}
        {currency}
      </span>
    </div>
    <div className="px-1">
      <RangeSlider
        min={0}
        max={highestPrice}
        value={[priceRange.minPrice, priceRange.maxPrice]}
        onInput={onPriceChange}
      />
    </div>
  </div>
);

const ViewControls = ({
  selectedAlignment,
  onAlignmentChange,
}: {
  selectedAlignment: number;
  onAlignmentChange: (alignment: number) => void;
}) => (
  <div className="flex items-center border border-black">
    <button
      onClick={() => onAlignmentChange(1)}
      className={`p-3 transition-all duration-200 border-r border-black ${
        selectedAlignment === 1
          ? "bg-black text-white"
          : "bg-white text-black hover:bg-gray-100"
      }`}
      aria-label="Grid view 3x3"
    >
      <Grid3X3 />
    </button>
    <button
      onClick={() => onAlignmentChange(2)}
      className={`p-3 transition-all duration-200 ${
        selectedAlignment === 2
          ? "bg-black text-white"
          : "bg-white text-black hover:bg-gray-100"
      }`}
      aria-label="Grid view 2x2"
    >
      <Grid2X2 />
    </button>
  </div>
);

const FilterSection = ({
  title,
  children,
  isOpen = true,
  onToggle,
}: {
  title: string;
  children: React.ReactNode;
  isOpen?: boolean;
  onToggle?: () => void;
}) => (
  <div className="border-b border-gray-200 last:border-b-0 pb-4 last:pb-0">
    <button
      onClick={onToggle}
      className="flex justify-between items-center w-full py-2 text-left"
    >
      <h3 className="font-bold text-black text-sm uppercase tracking-wide">
        {title}
      </h3>
      {isOpen ? <ChevronUp /> : <ChevronDown />}
    </button>
    {isOpen && <div className="mt-3">{children}</div>}
  </div>
);

const CompactFilterBar = ({
  categories,
  selectedCategories,
  setSelectedCategories,
  priceRange,
  onPriceChange,
  onClearAll,
}: {
  categories: Category[] | null;
  selectedCategories: Category[];
  setSelectedCategories: Dispatch<SetStateAction<Category[]>>;
  priceRange: PriceRange;
  onPriceChange: (values: number[]) => void;
  onClearAll: () => void;
}) => {
  const [isPriceOpen, setIsPriceOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-4 mb-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm font-bold text-black uppercase tracking-wide mr-2">
          Filters:
        </span>

        <div className="relative">
          <button
            onClick={() => setIsPriceOpen(!isPriceOpen)}
            className="flex items-center gap-2 px-3 py-2 border border-gray-400 rounded text-sm font-medium hover:border-black transition-colors"
          >
            Price
            {isPriceOpen ? <ChevronUp /> : <ChevronDown />}
          </button>
          {isPriceOpen && (
            <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-gray-300 rounded-lg shadow-lg z-20 p-4">
              <PriceFilter
                priceRange={priceRange}
                onPriceChange={onPriceChange}
                highestPrice={HIGHEST_PRICE}
              />
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
            className="flex items-center gap-2 px-3 py-2 border border-gray-400 rounded text-sm font-medium hover:border-black transition-colors"
          >
            Categories
            {selectedCategories.length > 0 && (
              <span className="bg-black text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                {selectedCategories.length}
              </span>
            )}
            {isCategoriesOpen ? <ChevronUp /> : <ChevronDown />}
          </button>
          {isCategoriesOpen && (
            <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-gray-300 rounded-lg shadow-lg z-20 p-4 max-h-80 overflow-y-auto">
              {!categories ? (
                <div className="flex justify-center py-4">
                  <ProgressSpinner />
                </div>
              ) : (
                <CategorySelector
                  selectedCategories={selectedCategories}
                  setSelectedCategories={setSelectedCategories}
                  categories={categories}
                />
              )}
            </div>
          )}
        </div>

        {(selectedCategories.length > 0 ||
          priceRange.minPrice > 0 ||
          priceRange.maxPrice < HIGHEST_PRICE) && (
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            <span className="text-sm text-gray-600">Active:</span>
            {selectedCategories.map((c) => (
              <span
                key={c.category_id}
                className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-sm"
              >
                {c.category_name}
                <button
                  onClick={() =>
                    setSelectedCategories((prev) =>
                      prev.filter((x) => x.category_id !== c.category_id)
                    )
                  }
                  className="hover:text-red-600"
                >
                  <X size={14} />
                </button>
              </span>
            ))}
            {(priceRange.minPrice > 0 ||
              priceRange.maxPrice < HIGHEST_PRICE) && (
              <span className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-sm">
                Price: {priceRange.minPrice}
                {currency}-{priceRange.maxPrice}
                {currency}
              </span>
            )}
            <button
              onClick={onClearAll}
              className="text-sm text-black hover:underline font-medium ml-2"
            >
              Clear All
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const MobileFilterSheet: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  categories: Category[] | null;
  selectedCategories: Category[];
  setSelectedCategories: Dispatch<SetStateAction<Category[]>>;
  priceRange: PriceRange;
  onPriceChange: (values: number[]) => void;
}> = ({
  isOpen,
  onClose,
  categories,
  selectedCategories,
  setSelectedCategories,
  priceRange,
  onPriceChange,
}) => (
  <div
    className={`fixed inset-0 z-50 transform transition-all duration-300 ease-in-out ${
      isOpen ? "translate-x-0" : "translate-x-full"
    } lg:hidden`}
  >
    <div
      className="absolute inset-0 bg-black bg-opacity-70 transition-opacity duration-300"
      onClick={onClose}
    />
    <div className="absolute right-0 top-0 h-full w-80 bg-white overflow-y-auto border-l border-black">
      <div className="p-6 pb-24">
        <div className="flex justify-between items-center mb-8 pb-4 border-b border-black">
          <h2 className="text-xl font-bold text-black">FILTERS</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 transition-colors duration-200"
            aria-label="Close filters"
          >
            <svg
              className="w-5 h-5 text-black"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-8">
          <FilterSection title="Price Range">
            <PriceFilter
              priceRange={priceRange}
              onPriceChange={onPriceChange}
              highestPrice={HIGHEST_PRICE}
            />
          </FilterSection>
          <FilterSection title="Categories">
            {!categories ? (
              <div className="flex justify-center py-4">
                <ProgressSpinner />
              </div>
            ) : (
              <CategorySelector
                selectedCategories={selectedCategories}
                setSelectedCategories={setSelectedCategories}
                categories={categories}
              />
            )}
          </FilterSection>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-black p-4">
        <button
          onClick={onClose}
          className="w-full bg-black text-white py-3 px-4 font-bold hover:bg-gray-800 transition-colors duration-200 text-sm uppercase tracking-wide"
        >
          Apply Filters
        </button>
      </div>
    </div>
  </div>
);

// ---------- Main page ----------

const ShopPage = () => {
  const [categories, setCategories] = useState<Category[] | null>(null);
  // Store the TRANSFORMED products only. No raw list, no duplicate state.
  const [allProducts, setAllProducts] = useState<Product[] | null>(null);
  const [priceRange, setPriceRange] = useState<PriceRange>(INITIAL_PRICE_RANGE);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [selectedAlignment, setSelectedAlignment] = useState(1);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Guard so effects don't fire on mount
  const filtersReady = useRef(false);
  // Prevent overlapping requests
  const requestSeq = useRef(0);
  const priceDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- INITIAL LOAD (single request, no duplicates) ----
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const [productsData, categoriesData] = await Promise.all([
          publicGetProducts(),
          getCategories(),
        ]);
        if (cancelled) return;
        setAllProducts(transformAll(productsData));
        setCategories(categoriesData);
      } catch (err) {
        console.error("Error initializing shop:", err);
        if (!cancelled) setAllProducts([]);
      } finally {
        if (!cancelled) filtersReady.current = true;
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- FILTER FETCH ----
  const applyFilters = useCallback(
    async (cats: Category[], range: PriceRange) => {
      const seq = ++requestSeq.current;
      setIsFiltering(true);
      try {
        const filters: FilterParams = {
          category_ids: cats.map((c) => Number(c.category_id)),
          min_price: range.minPrice,
          max_price: range.maxPrice,
        };
        const data = await publicGetFiltredProducts(filters);
        // If a newer request started, ignore this stale response
        if (seq !== requestSeq.current) return;
        setAllProducts(transformAll(data));
        setCurrentPage(1);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        console.error("Filter error:", err);
        setAllProducts([]);
      } finally {
        if (seq === requestSeq.current) setIsFiltering(false);
      }
    },
    []
  );

  // Categories change → immediate fetch
  useEffect(() => {
    if (!filtersReady.current) return;
    applyFilters(selectedCategories, priceRange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategories]);

  // Price change → debounced fetch
  useEffect(() => {
    if (!filtersReady.current) return;
    if (priceDebounce.current) clearTimeout(priceDebounce.current);
    priceDebounce.current = setTimeout(() => {
      applyFilters(selectedCategories, priceRange);
    }, 400);
    return () => {
      if (priceDebounce.current) clearTimeout(priceDebounce.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceRange]);

  const handlePriceChange = useCallback((values: number[]) => {
    const [minPrice, maxPrice] = values;
    setPriceRange({ minPrice, maxPrice });
  }, []);

  const handleClearAll = useCallback(() => {
    setSelectedCategories([]);
    setPriceRange(INITIAL_PRICE_RANGE);
  }, []);

  // ---- PAGINATION ----
  const totalProducts = allProducts?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));

  // Slice is cheap; memo so we don't re-allocate the array on unrelated re-renders
  const pageProducts = useMemo(() => {
    if (!allProducts) return [];
    const start = (currentPage - 1) * PAGE_SIZE;
    return allProducts.slice(start, start + PAGE_SIZE);
  }, [allProducts, currentPage]);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Clamp page if filters shrank the list
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const isLoading = isFiltering || allProducts === null;
  const isEmpty = !isLoading && allProducts !== null && allProducts.length === 0;

  const gridClass =
    selectedAlignment === 1
      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
      : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6";

  return (
    <>
      <NavBar currentPage="shop" />
      <div className="min-h-screen bg-white">
        <ShopHero />

        <div className="container mx-auto px-4 py-8 lg:py-12">
          {/* Mobile filter trigger */}
          <div className="lg:hidden flex items-center justify-between mb-6 border-b border-gray-300 pb-4">
            <button
              onClick={() => setIsMobileFilterOpen(true)}
              className="flex items-center gap-2 px-4 py-3 bg-white border border-black hover:bg-black hover:text-white transition-all duration-200 font-medium text-sm"
            >
              <FilterIcon />
              <span>FILTERS</span>
              {(selectedCategories.length > 0 ||
                priceRange.minPrice > 0 ||
                priceRange.maxPrice < HIGHEST_PRICE) && (
                <span className="bg-black text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  {selectedCategories.length +
                    (priceRange.minPrice > 0 ||
                    priceRange.maxPrice < HIGHEST_PRICE
                      ? 1
                      : 0)}
                </span>
              )}
            </button>
            <ViewControls
              selectedAlignment={selectedAlignment}
              onAlignmentChange={setSelectedAlignment}
            />
          </div>

          <div className="flex flex-col">
            <div className="hidden lg:block">
              <CompactFilterBar
                categories={categories}
                selectedCategories={selectedCategories}
                setSelectedCategories={setSelectedCategories}
                priceRange={priceRange}
                onPriceChange={handlePriceChange}
                onClearAll={handleClearAll}
              />
            </div>

            <main className="flex-1">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
                <p className="text-black font-medium">
                  <span className="font-bold">{totalProducts}</span> PRODUCTS
                  {totalProducts > 0 && (
                    <span className="text-gray-500 font-normal ml-2">
                      (Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                      {Math.min(currentPage * PAGE_SIZE, totalProducts)})
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-black hidden sm:block font-medium">
                    VIEW:
                  </span>
                  <ViewControls
                    selectedAlignment={selectedAlignment}
                    onAlignmentChange={setSelectedAlignment}
                  />
                </div>
              </div>

              {isLoading ? (
                <div className="flex justify-center items-center py-20">
                  <div className="text-center">
                    <ProgressSpinner className="mb-4" />
                    <p className="text-black font-medium">LOADING PRODUCTS...</p>
                  </div>
                </div>
              ) : isEmpty ? (
                <div className="text-center py-20 border border-gray-300 rounded-lg p-8">
                  <div className="max-w-md mx-auto">
                    <div className="w-16 h-16 bg-black flex items-center justify-center mx-auto mb-4 rounded">
                      <svg
                        className="w-8 h-8 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-black mb-2">
                      NO PRODUCTS FOUND
                    </h3>
                    <p className="text-black mb-6">
                      Try adjusting your filters to find what you're looking for.
                    </p>
                    <button
                      onClick={handleClearAll}
                      className="bg-black text-white px-6 py-3 hover:bg-gray-800 transition-colors duration-200 font-bold text-sm uppercase tracking-wide border border-black rounded"
                    >
                      CLEAR ALL FILTERS
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className={gridClass}>
                    {pageProducts.map((product,i) => (
                      <ProductCard key={product.productId} product={product} 
                          imageLoading={i < 4 ? "eager" : "lazy"}
                      />
                    ))}
                  </div>

                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                  />
                </>
              )}
            </main>
          </div>
        </div>

        <MobileFilterSheet
          isOpen={isMobileFilterOpen}
          onClose={() => setIsMobileFilterOpen(false)}
          categories={categories}
          selectedCategories={selectedCategories}
          setSelectedCategories={setSelectedCategories}
          priceRange={priceRange}
          onPriceChange={handlePriceChange}
        />
      </div>
      <MyFooter />
    </>
  );
};

export default ShopPage;