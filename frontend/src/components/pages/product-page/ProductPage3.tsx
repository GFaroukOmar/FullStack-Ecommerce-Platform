import NavBar from "../../NavBar";
import {Swiper, SwiperRef, SwiperSlide} from 'swiper/react';
import 'swiper/css';
import '@leenguyen/react-flip-clock-countdown/dist/index.css';
import {backendApiUrl, currency, productToProductCardProps, transformDBProduct} from "../../../utils";
import {CartProduct, Product,ProductAttribute,ProductAttributeValue,ProductCardProps,PublicDBProductReview,Variation} from "../../../types";
import React, { useContext, useEffect,useRef, useState} from "react";
import useSmallScreen from "../../../hooks/useSmallScreen";
import FlipClockCountdown from '@leenguyen/react-flip-clock-countdown';
import {FilledHeartIcon, HeartIcon, MinusIcon, PlusIcon} from "../../Icons";
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {useCart} from "../../../hooks/CartContext";
import {useNotification} from "../../../hooks/useNotification";
import { ProgressSpinner } from "primereact/progressspinner";
import {publicGetFiltredProducts, publicGetProductById, publicGetProductReviews} from "../../../api"
import { useParams } from "react-router-dom";
import { UserContext } from "../../../hooks/UserContext";
import { ThumbsUp, ThumbsDown } from "lucide-react"; // icons (shadcn/lucide)
import ProductCard, { ProductCardType1 } from "../../product-card";
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';


interface ProductPageProduct extends Product{
    reviews:PublicDBProductReview[]
    rating:{"rating":number,"reviews":number}
}
interface AttributeSelectorProps {
    attributes: ProductAttribute[];
    selectedValues: { attributeId: number; valueId: number; value: string; }[] | null;
    selectValue: (val:any) => void;
}



type ReviewsPopupProps = {
  isOpen: boolean;
  onClose: () => void;
  productId:number,
      setProduct:React.Dispatch<React.SetStateAction<ProductPageProduct | null>>

};

type Review = {
  reviewId: number;
  author: string;
  rating: number;
  title: string|null;
  content: string | null;
  isHelpfulCount:number,
  isNotHelpfulCount:number,
  initialHelpful: boolean | null;
};
const ReviewsPopup: React.FC<ReviewsPopupProps> = ({ isOpen, onClose,productId,setProduct}) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const fetchReviews = async (newOffset: number) => {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      const data = await  publicGetProductReviews(productId,offset,25)
        console.log("reviews data is ",data)
        const tempReviews :Review[]=data.map(dbr=>({
            ...dbr,
            reviewId:dbr.review_id,
            initialHelpful:dbr.is_helpful,
            content:dbr.comment,
            isHelpfulCount:dbr.is_helpful_counter,
            isNotHelpfulCount:dbr.is_not_helpful_counter,
        }))
      if (data.length < 25) setHasMore(false);

      setReviews((prev) => [...prev, ...tempReviews]);
      setOffset(newOffset + 25);
    } catch (err) {
      console.error("Failed to fetch reviews", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setReviews([]);
      setOffset(0);
      setHasMore(true);
      fetchReviews(0);
    }
  }, [isOpen]);

  const handleScroll = () => {
    if (!containerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;

    if (scrollTop + clientHeight >= scrollHeight - 50) {
    //   fetchReviews(offset);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="popup-overlay" onClick={(e)=>{e.stopPropagation();onClose()}}>
      <div className="popup-content" ref={containerRef} onScroll={handleScroll}>
        <div className="popup-header">
          <h2>Reviews</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="popup-body">
          {reviews.map((r,index) => (
            <AccordionReviewCell setProduct={setProduct}
              {...r} 
            />
          ))}
          {loading && <p className="loading">Loading...</p>}
          {!hasMore && <p className="end">No more reviews</p>}
        </div>
      </div>
    </div>
  );
};

function withLazyImages(html: string): string {
  return html.replace(/<img(?![^>]*loading=)/g, '<img loading="lazy"');
}

const Clock=({discountEndTime,isSmallScreen}:{discountEndTime:string | undefined,isSmallScreen:boolean})=>{
    return(
        <FlipClockCountdown to={Date.parse(discountEndTime ||"")}
                            labels={['DAYS', 'HOURS', 'MINUTES', 'SECONDS']}
                            labelStyle={{fontSize: 12, fontWeight: 500, textTransform: 'uppercase', color: 'gray'}}
                            digitBlockStyle={{

                                width:isSmallScreen?30: 32,
                                height:isSmallScreen?30:32,
                                fontSize: 20    ,
                                backgroundColor: 'white',
                                color: 'black'
                            }}
                            showSeparators={!isSmallScreen}
                            duration={0.5}
        >
            {/* <h4>No Offer!</h4> */}
        </FlipClockCountdown>
    )
}

interface AccordionReviewCellProps extends Review{
    setProduct:React.Dispatch<React.SetStateAction<ProductPageProduct | null>>
}
const AccordionReviewCell:React.FC<AccordionReviewCellProps> = ({
    reviewId,
  author,
  rating,
  title,
  content,
  initialHelpful = null,
  setProduct,
  isHelpfulCount,
  isNotHelpfulCount,
}) => {
  const [isHelpful, setIsHelpful] = useState<boolean | null >(initialHelpful);
  const [isHelpfulCounter, setIsHelpfulCounter] = useState<number>(isHelpfulCount);
  const [isNotHelpfulCounter, setIsNotHelpfulCounter] = useState<number>(isNotHelpfulCount);
  const [loading, setLoading] = useState<boolean | null >(false);
  const changeProduct = (isHelpful:boolean |null )=>{
    setProduct(prev => {
        if (!prev) return prev;

            return {
                ...prev,
                reviews: prev.reviews.map(r =>
                r.review_id === reviewId
                    ? { ...r, is_helpful: false } // create a new object with updated value
                    : r
                ),
            };
        });
  }
    const user = useContext(UserContext)
  const handleVote = async (value: boolean | null) => {
  if (loading) return;

  setLoading(true);

  try {
    // update local helpful state
    setIsHelpful(value);
    changeProduct(value);
    // adjust counters
    setIsHelpfulCounter((prev) => {
      if (isHelpful === null && value === true) return prev + 1;      // from null -> true
      if (isHelpful === true && value === null) return prev - 1;      // from true -> null
      if (isHelpful === false && value === true) return prev + 1;     // from false -> true (switch sides)
      if (isHelpful === true && value === false) return prev - 1;     // from true -> false (switch sides)
      return prev;
    });

    setIsNotHelpfulCounter((prev) => {
      if (isHelpful === null && value === false) return prev + 1;     // from null -> false
      if (isHelpful === false && value === null) return prev - 1;     // from false -> null
      if (isHelpful === true && value === false) return prev + 1;     // from true -> false (switch sides)
      if (isHelpful === false && value === true) return prev - 1;     // from false -> true (switch sides)
      return prev;
    });

    // backend call
    if (value === null) {
      await user.deleteReview(reviewId, undefined);
    } else {
      await user.voteReview(reviewId, value, undefined);
    }
  } finally {
    setLoading(false);
  }
};

const handleUpvote = () => handleVote(isHelpful === true ? null : true);
const handleDownvote = () => handleVote(isHelpful === false ? null : false);
 
  return (
    <div className="rounded-2xl shadow-md max-w-md bg-white mb-3">
      

      {/* Rating */}
        <Stack spacing={1}>                    
            <Rating name="half-rating-read" defaultValue={rating} precision={0.1} readOnly />
        </Stack>

      {/* Title */}
      <div className="bold">{title}</div>

      {/* Content */}
      <p style={{color:"gray"}} className="text-gray-700 text-sm leading-relaxed">{content}</p>
        {/* Author */}
      <div className="semi-bold" color="gray">By: {author}</div>
      {/* Helpful Section */}
      <div className="d-flex  gap-1">
        <div
          onClick={handleUpvote}
          className={`flex items-center gap-2 scale pointer ${
            isHelpful === true ? "text-green-600 font-semibold" : "hover:text-green-600"
          }`}
        >
          <ThumbsUp size={16}  fill={isHelpful ? "black":"white"}/> 
          <p>{isHelpfulCounter}</p>
        </div>
        <div
          onClick={handleDownvote}
          className={`flex items-center gap-1 scale pointer ${
            isHelpful === false ? "text-red-600 font-semibold" : "hover:text-red-600"
          }`}
        >
          <ThumbsDown fill={isHelpful === false ? "black":"white"} size={16} />
          <p>{isNotHelpfulCounter}</p>
        </div>
      </div>
    </div>
  );
};
const ReviewsSection=({product,setProduct}:{setProduct:React.Dispatch<React.SetStateAction<ProductPageProduct | null>>,product:ProductPageProduct})=>{
    const [reviewsPopup,setReviewsPopup] = useState(false)
    const user = useContext(UserContext)
    const handleCreateReviwe = ()=>{
        user.createReview(product.productId)
    }
    const [reviews,setReviews] = useState<Review[]>(product.reviews.map(r=>({
        ...r,
        rating:r.rating,
        content:r.comment,
        initialHelpful:r.is_helpful,
        reviewId:r.review_id,
        isHelpfulCount:r.is_helpful_counter,
        isNotHelpfulCount:r.is_not_helpful_counter

    })))
    
    return(
        <div id="reviews" >
            <ReviewsPopup setProduct={setProduct} productId={product.productId} isOpen={reviewsPopup} onClose={()=>setReviewsPopup(false)}></ReviewsPopup>
        <Accordion defaultExpanded={false} style={{boxShadow:"none",padding:0,margin:0}}>
        <AccordionSummary
        style={{padding:0,margin:0}}
          expandIcon={<ExpandMoreIcon/>}
        >
          <Typography component="span"><div><h6>Reviews</h6> <p>⭐{product.rating.rating}/{product.rating.reviews} Reviews</p></div></Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography>
            <a onClick={handleCreateReviwe}> Make a review</a>
            {reviews.map(r=>(<AccordionReviewCell setProduct={setProduct}  {...r}></AccordionReviewCell>))}

            <button onClick={()=>{setReviewsPopup(true)}}>See all Reviwes</button>
           
          </Typography>
        </AccordionDetails>
      </Accordion>     
        </div>
    )
}

const AttributeSelector: React.FC<AttributeSelectorProps> = ({
                                                                        attributes,
                                                                        selectedValues,
                                                                        selectValue,
                                                                    }) => {
    if(!selectedValues) {
        
        return (<></>)
    }
    return (
        <div>
            {attributes.map((attr:ProductAttribute) => (
                <div style={{ marginBottom: 8 }} key={attr.attributeId}>
                    {attr.attributeType === "label" && (
                        <div className="values-container">
                            {attr.values.map((v) => (
                                <div
                                    key={v.valueId}
                                    onClick={() =>
                                        selectValue({
                                            attributeId: attr.attributeId,
                                            valueId: v.valueId,
                                            value: v.value,
                                        })
                                    }
                                    className={`value-cell ${
                                        selectedValues.find(
                                            (x) =>
                                                x.attributeId === attr.attributeId &&
                                                x.valueId === v.valueId
                                        )
                                            ? "selected"
                                            : ""
                                    }`}
                                >
                                    {v.value}
                                </div>
                            ))}
                        </div>
                    )}

                    {attr.attributeType === "color" && (
                        <div className="values-container">
                            {attr.values.map((v) => (
                                <div
                                    key={v.valueId}
                                    onClick={() =>
                                        selectValue({
                                            attributeId: attr.attributeId,
                                            valueId: v.valueId,
                                            value: v.value,
                                        })
                                    }
                                    className={`value-cell ${
                                        selectedValues.find(
                                            (x) =>
                                                x.attributeId === attr.attributeId &&
                                                x.valueId === v.valueId
                                        )
                                            ? "selected"
                                            : ""
                                    }`}
                                    style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: "50%",
                                        backgroundColor: v.color_code || "black",
                                    }}
                                />
                            ))}
                        </div>
                    )}

                    {attr.attributeType === "pattern" && (
                        <div className="values-container">
                            {attr.values.map((v) => (
                                <img
                                    key={v.valueId}
                                    loading="lazy"
                                    src={
                                        v.media?.url
                                            ? `${backendApiUrl}/${v.media.url}`
                                            : "/placeholder.png"
                                    }
                                    alt={v.media?.altText || ""}
                                    style={{ width: 80, height: 80 }}
                                    onClick={() =>
                                        selectValue({
                                            attributeId: attr.attributeId,
                                            valueId: v.valueId,
                                            value: v.value,
                                        })
                                    }
                                    className={`value-cell ${
                                        selectedValues.find(
                                            (x) =>
                                                x.attributeId === attr.attributeId &&
                                                x.valueId === v.valueId
                                        )
                                            ? "selected"
                                            : ""
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
const ProductPageLeft=({product,swiperRef}:{product:Product,swiperRef: React.RefObject<SwiperRef | null>})=>{
    return(
        <div style={{position:"sticky"}} className={"product-page-left"}>
            <Swiper
                ref={swiperRef}
                spaceBetween={50}
                slidesPerView={1}
            >

                {product && [product.media.find(m=>m.mediaId===product.mainMediaId)  ,...product.media.filter(m=>m.mediaId!==product.mainMediaId),...product.variations.flatMap(v=>v.media)].map((media,index)=>(
                    <>
                        {media?.mediaId &&
                            <SwiperSlide className={"product-page-image-slide"} style={{backgroundColor:"black"}} key={index} >
                                <img loading={"lazy"}  alt={media.altText||"product"} src={backendApiUrl+"/"+media.url}/>
                            </SwiperSlide>
                        }
                    </>
                ))}

            </Swiper>
            <div className={"images-thumbnails"}>
                {product && [product.media.find(m=>m.mediaId===product.mainMediaId)  ,...product.media.filter(m=>m.mediaId!==product.mainMediaId),...product.variations.flatMap(v=>v.media)].map((media,index)=>(

                    <img loading={"lazy"} key={index} onClick={()=>swiperRef.current?.swiper.slideTo(index)}
                         alt={media?.altText || ""} src={backendApiUrl+"/"+media?.url}/>


                ))}
            </div>
                                  
        </div>
    )
}
const ProductInformation=({product}:{product:ProductPageProduct})=>{
    const [isSmallScreen] = useSmallScreen()
    const isDiscount = ()=>{
        if(!product) return
        if(!product.discountEndTime)return false
        try {
            Date.parse(product.discountEndTime )
            return true
        }
        catch (e){

            return false
        }
    }
    return(
        <div>
            <div className={"bread-cramp"}>
                <a href={"/"}>home</a>
                &gt;
                <a href={"/shop"}>shop</a>
            </div>            
            <h4>{product.productName}</h4>
            {/* <div>⭐⭐⭐⭐⭐<a href="#reviews">(10 reviews)</a></div> */}
            <div className="d-flex gap-2">
                 <Stack spacing={1}>                    
                    <Rating name="half-rating-read" defaultValue={product.rating.rating} precision={0.1} readOnly />
                </Stack>
                
                <a href="#reviews">({product.rating.reviews} reviews)</a>
                </div>
            {/* 5 stars */}            
            <p className={"text16"} style={{color:"gray"}} dangerouslySetInnerHTML={{__html:product.shortDescription || ""}}/>            
            <div className={"pricing-container"}>
                <h6>{currency}{product.discountPrice || product.price}</h6>
                {product.discountPrice && <h6 className={"price-before-discount"}>{currency}{product.price}</h6>}
            </div>
            {isDiscount() && <Clock discountEndTime={product.discountEndTime} isSmallScreen={isSmallScreen}/>}
        </div>
    )
}
const ButtonsSection=({product,_selectedVariation,findMatchingVariation,selectedAttributeValues}:{product:Product,findMatchingVariation:Function,selectedAttributeValues:any,_selectedVariation:Variation | null})=>{
    const {addToWishlist,removeFromWishlist} = useContext(UserContext);
    const [isInWishlist,setIsInWishlist] = useState(product.isInWishlist)
    const [loadingWishlist, setLoadingWishlist] = useState(false)
    const {addNotification} = useNotification()
    const handleToggleWishlist = async () => {
    setLoadingWishlist(true);

    try {
        if (isInWishlist) {
        await removeFromWishlist(product.productId);
        setIsInWishlist(false);
        } else {
        await addToWishlist(product.productId);
        setIsInWishlist(true);
        }
    } finally {
        setLoadingWishlist(false);
    }
    };
    let cart=useCart()
    const disabled =
  product.attributes.length > 0
    ? !_selectedVariation // variable product: must select a variation
    : false; 
    const [selectedQuantity, setSelectedQuantity] = useState<number>(() => {
        const foundItem = cart.items.find(
            (item) =>
            product.productId === item.productId &&
            (_selectedVariation?.variationId ?? null) === (item.variationId ?? null)
        );
        return foundItem?.cartQuantity ?? 1;
        });
    const handleDecrease = () => {
        if (selectedQuantity > 1) {
            setSelectedQuantity(selectedQuantity - 1);
        }
    };

    const handleIncrease = () => {
        if(!product || disabled) return
        // if there is a selected variation it's not product.stockQuantity but _selectedVariation.stockQuantity
        if(!_selectedVariation) {
            if(selectedQuantity< Math.min(product.stockQuantity,product.maxSellingQuantity|| product.stockQuantity))
                setSelectedQuantity(selectedQuantity + 1);    
            return
        }
        if(selectedQuantity< Math.min(_selectedVariation.stockQuantity,product.maxSellingQuantity|| product.stockQuantity))
            setSelectedQuantity(selectedQuantity + 1);
    };

    const addToCart = () => {
        
        if(!product)return
        if(disabled) return
        let cartProduct:CartProduct
    
        if(product.attributes.length===0){
            cartProduct = {
                productId: product.productId,                
                productName: product.productName,
                cartQuantity: selectedQuantity,
                price: product.price,
                discountPrice: product.discountPrice,
                stockQuantity: product.stockQuantity,
                maxSellingQuantity: product.maxSellingQuantity,                
                thumbnailImage:product.media[0] ?  backendApiUrl+"/"+product.media.find(m=>m.mediaId===product.mainMediaId)?.url || product.media[0].url : "/placeholder.png"
            };            
        }
        else{
            const variation = findMatchingVariation(selectedAttributeValues);    
            if(!variation) {
                addNotification("error","Can't add to cart","can't add product to cart")
                return
            }
            cartProduct = {
                productId: product.productId,
                variationId: variation.variationId,
                productName: product.productName,
                cartQuantity: selectedQuantity,
                price: product.price,
                discountPrice: product.discountPrice,
                stockQuantity: variation.stockQuantity,
                maxSellingQuantity: product.maxSellingQuantity,
                thumbnailImage:variation ? variation.media[0] ? backendApiUrl+"/"+variation.media[0].url : "/placeholder.png" :backendApiUrl+"/"+product.media.find(m=>m.mediaId===product.mainMediaId)?.url || "/placeholder.png",
                attributes: variation.attributes && variation.attributes,
            };
        }
        

        
        cart.addToCart(cartProduct);
        addNotification("success","Added To Cart",`${product.productName} has been added to your cart successfully`)
        
    
    };
    
    return(
        <>
        
            <div className="quantity-wishlist-container">
                <div className="quantity-controller">
                    <div
                        className={disabled ? "not-allowed": "pointer"}
                        style={{ cursor: disabled ? "not-allowed" : undefined }}
                        onClick={disabled ? undefined : handleDecrease}
                    >
                        <MinusIcon />
                    </div>

                    <input
                        type="number"
                        min="1"
                        max={
                            !disabled?
                            _selectedVariation?
                            Math.min(
                                // not the product stock quantity but the variation stock quantity
                                    product.maxSellingQuantity || product.stockQuantity,
                                    product.stockQuantity
                                )
                                :Math.min(
                                    product.maxSellingQuantity || product.stockQuantity,
                                    product.stockQuantity
                                )
                                : undefined
                        }
                        value={disabled ? "" : selectedQuantity }
                        disabled={!_selectedVariation}
                        style={{ cursor: disabled ? "not-allowed" : undefined }}
                        onChange={
                            !disabled?
                            _selectedVariation
                                ? (e) => {
                                    const newValue = Math.min(
                                        // not the product stock quantity but the variation stock quantity
                                        parseInt(e.target.value) || product.stockQuantity,
                                        product.maxSellingQuantity || product.stockQuantity,
                                        product.stockQuantity
                                    );
                                    setSelectedQuantity(newValue);
                                }
                                :
                                (e) => {
                                    const newValue = Math.min(
                                        // not the product stock quantity but the variation stock quantity
                                        parseInt(e.target.value) || product.stockQuantity,
                                        product.maxSellingQuantity || product.stockQuantity,
                                        product.stockQuantity
                                    );
                                    setSelectedQuantity(newValue);
                                }
                                : undefined
                        }
                    />

                    <div
                        className={disabled ? "pointer" : ""}
                        style={{ cursor: disabled ? "not-allowed" : undefined }}
                        onClick={disabled ? undefined :  handleIncrease}
                    >
                        <PlusIcon />
                    </div>
                </div>

                <button
                    className="add-to-wishlist"
                    disabled={loadingWishlist}
                    onClick = {() => {
                        handleToggleWishlist()
                    }}
                    // disabled={!_selectedVariation}
                    // style={{ cursor: !_selectedVariation ? "not-allowed" : undefined }}
                >
                    {isInWishlist ? (<><FilledHeartIcon /> Remove from wishlist </>):(<><HeartIcon /> add to wishlist</>)}
                </button>
            </div>

            <div>
                <button
                    onClick={disabled ? undefined : addToCart}
                    disabled={disabled}
                    className="add-to-cart-button"
                    style={{
                        backgroundColor: disabled ? "gray" : undefined,
                        cursor: disabled ? "not-allowed" : undefined,
                    }}
                >
                    {disabled ? "Not Available !" : "add to cart"}
                </button>
            </div>
        </>
    )
}


const ProductPage = () => {
    const { productId } = useParams<{ productId: string }>();
    const [product, setProduct] = useState<ProductPageProduct|null>(null)
    
    const [selectedAttributeValues, setSelectedAttributeValues] = useState<{attributeId:number,valueId:number,value:string}[] | null >(product?.attributes ? [] : null )
    const [_selectedVariation, setSelectedVariation] = useState<Variation | null>( null);
    const swiperRef = useRef<SwiperRef | null>(null)
    const safeDescription = withLazyImages(product && product.description || "");
    const [recomended,setRecomended] = useState<ProductCardProps[]>([])

    useEffect(()=>{
        publicGetProductById(Number(productId)).then(data=>{
            console.log("recieved_product",data)
            const product = transformDBProduct(data)            
            setProduct({...product, isInWishlist: data.is_in_wishlist,reviews:data.reviews,rating:{rating:4.5,reviews:2}})
            setSelectedAttributeValues(product.attributes ? [] : null )
        })
        publicGetFiltredProducts({category_ids: product?.categoryIds}).then(data=>{
            const products = data.map(transformDBProduct)
            setRecomended(products.map(productToProductCardProps))          
        })
    },[])
    const findMatchingVariation = (selectedAttributeValues:{ attributeId: number, valueId: number }[]) => {
        if (!product || !selectedAttributeValues) return ;
        if(selectedAttributeValues.length< product.attributes.length) return

        // Loop through each variation
        for (let variation of product.variations) {
            // Check if the variation's attributes match all selected attributes
            const isMatch = selectedAttributeValues.every(selected => {
                // Look for a matching attribute in the variation's attributes
                return variation.attributes.some(
                    (attribute) => attribute.attributeId === selected.attributeId && attribute.valueId === selected.valueId
                );
            });

            // If all selected attributes match, return this variation
            if (isMatch) {
                return variation;
            }
        }

        return null;
    };

    const selectValue = ({ attributeId, valueId, value }: { attributeId: number, valueId: number, value: string }) => {
        if (!product ) return;
        if(!selectedAttributeValues) return //means no need to select no value, the product isn't variable        

        const others = selectedAttributeValues.filter(a => a.attributeId !== attributeId);
        const next = [...others, { attributeId, valueId, value }];
        setSelectedAttributeValues(next);

        // set logical selected variation (no sliding / no product mutation)
        const matchingVariation = findMatchingVariation(next);
        setSelectedVariation(matchingVariation ?? null);
    };


    if(!product) return (
        <>
            <NavBar/>
            <div style={{display:"flex",justifyContent:"center",alignItems:"center",height:"100vh"}} className={"container d-flex justify-content-center align-items-center w-100 h-100"}>
                <ProgressSpinner></ProgressSpinner>

            </div>
        </>
    )
    return(
        <>
            <NavBar/>
            <div className={"product-page-container container "}>
                 <ProductPageLeft product={product} swiperRef={swiperRef}/>
                <div className={"product-page-right "}>
                    <ProductInformation product={product}/>
                    <AttributeSelector
                        attributes={product.attributes ?? []}
                        selectedValues={selectedAttributeValues}
                        selectValue={selectValue}
                    />

                    <ButtonsSection product={product} findMatchingVariation={findMatchingVariation} selectedAttributeValues={selectedAttributeValues} _selectedVariation={_selectedVariation}></ButtonsSection>
                    {/*product description*/}


                     
                          
                     <Accordion defaultExpanded={false} style={{boxShadow:"none",padding:0,margin:0}}>
                        <AccordionSummary
                        style={{padding:0,margin:0}}
                        expandIcon={<ExpandMoreIcon/>}
                        //   aria-controls="panel1-content"
                        //   id="panel1-header"
                        >
                        <Typography component="span"><h6>Description</h6></Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                        <Typography>                            
                            <div id="product-description" style={{width:"100%",marginTop:20}}>
                                <div dangerouslySetInnerHTML={{__html:safeDescription||""}}/>
                            </div>    
                        </Typography>
                        </AccordionDetails>
                    </Accordion>  
                    
                    <Accordion defaultExpanded={false} style={{boxShadow:"none",padding:0,margin:0}}>
                        <AccordionSummary
                        style={{padding:0,margin:0}}
                        expandIcon={<ExpandMoreIcon/>}                        
                        >
                        <Typography component="span"><h6>Free delivery</h6></Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                        <Typography>                            
                            <p>Pick up from any store for free delivery</p>
                        </Typography>
                        </AccordionDetails>
                    </Accordion>  
                    <ReviewsSection setProduct={setProduct} product={product}></ReviewsSection>         

                    
                </div>        
            </div>
            <div className="container mt-5">
                <h5>Recomended</h5>
                <div  style={{overflowX:"auto",display:"flex",gap:16}}>                    
                    {recomended.map(p=>(<ProductCard cardType={2} {...p}></ProductCard>))}
                </div>
            </div>
        </>
)
}
export default ProductPage