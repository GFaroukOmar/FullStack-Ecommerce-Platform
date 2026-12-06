import React, { useEffect, useRef, useState, KeyboardEvent, ChangeEvent } from "react";
import { Search, X, TrendingUp } from "lucide-react";
import { DBProduct, Product, ProductCardProps } from "../types";
import { ProgressSpinner } from "primereact/progressspinner";
import { ProductCardType1 } from "./product-card";
import { publicSearchProducts } from "../api";
import { backendApiUrl, transformDBProduct } from "../utils";
import ProductCard from "./ProductCard";

type Props = {
  trending?: string[];
  recentThumbs?: {thumbnail:string,productId:number}[]; // urls
//   onSearch?: (q: string) => void;
};



const SearchBar: React.FC<Props> = ({
  trending = ["EVERYDAY SEAMLESS", "MENS SHORTS", "WOMENS SHORTS", "RUNNING"],
  recentThumbs = [],
//   onSearch,
}) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [products, setProducts] = useState<Product[] | null | undefined>(undefined);
    

  const doSearch = () => {
    setProducts(null)
    if (q.trim().length < 3) return;
    publicSearchProducts(q.trim()).then(data=>{
        console.log("results data:",data)
        const products :Product[] = data.map((dbp:DBProduct)=>{
                const product :Product= transformDBProduct(dbp)            
                return product
                // return {
                    // productName:product.productName,
                    // productId:product.productId,
                    // price:product.price,
                    // stockQuantity:product.stockQuantity,
                    // discountPrice:product.discountPrice,
                    // productCardImage:backendApiUrl +"/"+ product.media.find(m=>m.mediaId===product.mainMediaId)?.url ||"",
                    // badges:product.badges || [],
                    // categories:[],                    
                    // shortDescription:product.shortDescription,
                    // attributes:product.attributes?.map(attr=>({attributeName:attr.attributeName,value:attr.values[0]?.value})) || [],
                    // isInWishlist:product.isInWishlist,
                // }
            })
            setProducts(products)
    })



  };

  // lock body scroll when open
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      setMounted(true); // enables slide-in animation
      return () => {
        document.body.style.overflow = prev;
        setMounted(false);
      };
    }
  }, [open]);

  // ESC to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent | any) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Enter" && open) doSearch();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, q]);

  // ------------ styles (no frameworks) ------------
  const zBase = 9999;
  const styles = {
    triggerBtn: {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      cursor: "pointer",
      color: "#111",
      background: "transparent",
      border: "none",
      font: "inherit",
      padding: 0,
    } as React.CSSProperties,

    overlayRoot: {
      position: "fixed" as const,
      inset: 0,
      zIndex: zBase,
      overflow:"auto"
    },

    dim: {
      position: "absolute" as const,
      inset: 0,
      background: "rgba(0,0,0,0.65)",
    },

    panel: {
      position: "absolute" as const,
      top: 0,
      left: 0,
      right: 0,
      background: "#fff",
      boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
      padding: "18px 20px 22px",
      transform: mounted ? "translateY(0)" : "translateY(-12px)",
      opacity: mounted ? 1 : 0,
      transition: "transform 160ms ease, opacity 160ms ease",
    },

    panelInner: {
      maxWidth: 1200,
      margin: "0 auto",
    },

    searchBox: {
      margin: "0 auto",
      maxWidth: 720,
      background: "#f4f4f5",
      border: "1px solid #eee",
      borderRadius: 14,
      padding: "10px 12px",
      display: "grid",
      gridTemplateColumns: "32px 1fr 32px",
      alignItems: "center",
      gap: 10,
    },

    input: {
      outline: "none",
      border: "none",
      background: "transparent",
      fontSize: 16,
      color: "#111",
    },

    iconBtn: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 32,
      height: 32,
      borderRadius: 8,
      background: "transparent",
      border: "none",
      cursor: "pointer",
      color: "#666",
    } as React.CSSProperties,

    sections: {
      marginTop: 18,
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 32,
    },

    sectionTitle: {
      fontSize: 13,
      fontWeight: 800,
      letterSpacing: 0.4,
      color: "#111",
      display: "flex",
      alignItems: "center",
      gap: 8,
      textTransform: "uppercase" as const,
      marginBottom: 10,
    },

    chipRow: {
      display: "flex",
      flexWrap: "wrap" as const,
      gap: 8,
    },

    chip: {
      fontSize: 13,
      padding: "8px 12px",
      background: "#f4f4f5",
      border: "1px solid #eee",
      borderRadius: 999,
      cursor: "pointer",
      userSelect: "none" as const,
    },

    recentHeader: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },

    clearBtn: {
      fontSize: 12,
      fontWeight: 700,
      padding: "6px 12px",
      background: "#f4f4f5",
      border: "1px solid #eee",
      borderRadius: 999,
      cursor: "pointer",
    },

    thumbsRow: {
      display: "flex",
      gap: 8,
    },

    thumb: {
      width: 56,
      height: 72,
      borderRadius: 8,
      background: "#e5e5e5",
      objectFit: "cover" as const,
    },
  };

  // ------------------------------------------------

  return (
    <>
      {/* Trigger (put this in your navbar) */}
      <button style={styles.triggerBtn} onClick={() => setOpen(true)}>
        <Search size={18} /> Search
      </button>

      {/* Overlay */}
      {open && (
        <div style={styles.overlayRoot}>
          {/* black background (click to close) */}
          <div style={styles.dim} onClick={() => setOpen(false)} />

          {/* white top panel */}
          <div ref={panelRef} style={styles.panel}>
            <div style={styles.panelInner}>
              {/* centered search box */}
              <div style={styles.searchBox}>
                <Search size={18} />
                <input
                  autoFocus
                  placeholder="What are you looking for today?"
                  value={q}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setQ(e.target.value)}
                  onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                    if (e.key === "Enter") doSearch();
                  }}
                  style={styles.input}
                />
                <button
                  style={styles.iconBtn}
                  onClick={() => {
                    setQ("");
                    setOpen(false);
                  }}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              {/* SUGGESTIONS + RECENT */}
              <div style={styles.sections}>
                {/* Trending */}
                {/* <div>
                  <div style={styles.sectionTitle}>
                    <TrendingUp size={16} /> Trending Searches
                  </div>
                  <div style={styles.chipRow}>
                    {trending.map((t) => (
                      <button
                        key={t}
                        style={styles.chip}
                        onClick={() => setQ(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div> */}

                {/* Recently Viewed */}
                {/* <div>
                  <div style={styles.recentHeader}>
                    <div style={styles.sectionTitle}>Recently Viewed</div>
                    <button style={styles.clearBtn} onClick={() => {}}>
                      Clear
                    </button>
                  </div>
                  <div style={styles.thumbsRow}>
                    {recentThumbs.length
                      ? recentThumbs.map((src, i) => (
                          <img onClick={()=>window.location.href=`/product/${src.productId}`} key={i} src={src.thumbnail} alt="" style={styles.thumb} />
                        ))
                      : Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} style={styles.thumb} />
                        ))}
                  </div>
                </div> */}
              </div>
              {/* search resault*/}
              {products === undefined ?(<div></div>) : products === null ? (<div className="w-100 d-flex justify-content-center align-items-center">
                        <ProgressSpinner/>
                        </div>): products.length===0 ? <div>No resaults found !</div>
                        :<div className={"products-container d-flex gap-3 wrap"}>
                        {products.map(p=>{                        
                                return <ProductCard  key={p.productId} product={p}/>                            
                        })}
                    </div>}
              <div></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SearchBar;
