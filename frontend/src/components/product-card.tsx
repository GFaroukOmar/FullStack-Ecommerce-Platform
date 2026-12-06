import Badge from "./Badge";
import {FilledHeartIcon, HeartIcon} from "./Icons";
import {Badge as BadgeInterface} from "../types";
import {useCart} from "../hooks/CartContext";
import {useNotification} from "../hooks/useNotification";
import { useContext, useState } from "react";
import { UserContext } from "../hooks/UserContext";
import { useNavigate } from "react-router-dom";

export interface ProductCartProps{
    productId:number,
    variationId?:number
    attributes?:{attributeName:string,value:string}[]
    productName:string,
    productCardImage:string,
    price:number,
    categories:string[],
    discountPrice?:number,
    shortDescription?:string,
    badges:BadgeInterface[],
    overlayColor?:string,
    stockQuantity:number,
    isInWishlist:boolean
}


const ProductCardType1=({productId, productName, productCardImage, price, categories, discountPrice, badges,overlayColor="",
                            stockQuantity,attributes,shortDescription,cardsPerView=1,isInWishlist}
                            : ProductCartProps & {cardsPerView?:number} )=>{
    const {addNotification} = useNotification()
    const navigate = useNavigate();
    const {addToWishlist,removeFromWishlist} = useContext(UserContext);
    const [InWishlist,setInWishlist] = useState(isInWishlist)
    const [loadingWishlist, setLoadingWishlist] = useState(false)
    const handleToggleWishlist = async () => {
    setLoadingWishlist(true);

    try {
        if (InWishlist) {
        await removeFromWishlist(productId);
        setInWishlist(false);
        } else {
        await addToWishlist(productId);
        setInWishlist(true);
        }
    } finally {
        setLoadingWishlist(false);
    }
    };
    let cart=useCart()
    const addToCart=()=>{
        cart.addToCart({productId,productName,price,discountPrice,stockQuantity,thumbnailImage:productCardImage,attributes,cartQuantity:1})
        addNotification("success","added",`${productName} has been added to your cart successfully`)
    }
    return(

        <div className={`product-card-1 cards-per-view-${cardsPerView}`} onClick={()=>navigate(`/product/${productId}`)}>
            <div className={"upper-body"} aria-label={productName}
                 style={{backgroundImage:`url(${productCardImage})`,backgroundColor:overlayColor}}>
                <div className={"badges-wishlist"}>
                    <div className={"badges-container"}>
                        {badges.map(b=><Badge key={b.badgeName} {...b}/>)}
                    </div>
                    <div onClick = {(e) => {
                        e.stopPropagation();
                        !loadingWishlist && handleToggleWishlist()
                        
                    }} className={"scale pointer"}>
                        {InWishlist? <FilledHeartIcon/>:<HeartIcon/>}
                    </div>
                </div>
                <button className={"add-to-cart-button "} onClick={(e)=> {
                    e.stopPropagation();
                    addToCart();
                }}>Add To Cart</button>
            </div>
            <div className={"lower-body"}>
                <div className={"product-name-container d-flex justify-content-between w-100"}>
                    <p className={'product-name scale'}>{productName}</p>
                    <div onClick={(e)=>{
                    e.stopPropagation();
                    !loadingWishlist && handleToggleWishlist()
                }} className={"scale pointer"}>
                        {InWishlist? <FilledHeartIcon/>:<HeartIcon/>}
                    </div>
                </div>
                <div className={'pricing-container'}>
                    <p className={"scale"}>{discountPrice || price}$</p>
                    <p className={"price-before-discount scale"}>{discountPrice && price}$</p>
                </div>
                <div className={"short-description"}>{shortDescription}</div>
                <div className={"add-to-cart-button w-100"} onClick={(e)=>{
                    e.stopPropagation();
                    addToCart();
                }} >Add to cart</div>
                {/*<div className={"categories-container"}>*/}
                {/*    {categories.map(c=><p className={"scale"} key={c}>{c}</p>)}*/}
                {/*</div>*/}
            </div>
        </div>
    )
}

const ProductCardType2=({productId, productName, productCardImage, price, discountPrice, shortDescription,
                            badges,overlayColor="",stockQuantity,attributes,isInWishlist}:ProductCartProps)=>{
    const {addNotification} = useNotification()
    const {addToWishlist,removeFromWishlist} = useContext(UserContext);
    const [InWishlist,setInWishlist] = useState(isInWishlist)
    const [loadingWishlist, setLoadingWishlist] = useState(false)
    const navigate = useNavigate();
    const handleToggleWishlist = async () => {
    setLoadingWishlist(true);

    try {
        if (InWishlist) {
        await removeFromWishlist(productId);
        setInWishlist(false);
        } else {
        await addToWishlist(productId);
        setInWishlist(true);
        }
    } finally {
        setLoadingWishlist(false);
    }
    };
    let cart=useCart()
    const addToCart=()=>{
        cart.addToCart({productId,productName,price,discountPrice,stockQuantity,thumbnailImage:productCardImage,attributes,cartQuantity:1})
        addNotification("success","added",`${productName} has been added to your cart successfully`)
    }
    return(
        <div className={"product-card-2"}>
            <div style={{backgroundImage:`url(${productCardImage})`,backgroundColor:overlayColor}} className={"left-side pointer"} aria-label={productName}>
                <div className={'badges-container'}>
                    {badges.map(b=><Badge key={b.badgeName} {...b}/>)}
                </div>
            </div>
            <div className={"right-side"}>
                <div className={"product-info"}>
                    <p className={"product-name scale pointer"}>{productName}</p>
                    <div className={"pricing-container"}>
                        <p className={"scale pointer"}>{discountPrice}$</p>
                        <p className={"price-before-discount scale pointer"}>{price}$</p>
                    </div>
                    <p className={"short-description "}>{shortDescription}</p>
                </div>
                <div className={"actions"}>
                    <button className={"add-to-cart-button"} onClick={addToCart}>Add to cart</button>
                    <div onClick={(e)=>{
                            e.stopPropagation();

                            !loadingWishlist && handleToggleWishlist()
                        }} className={"wishlist scale pointer"}>
                            {InWishlist? <FilledHeartIcon/>:<HeartIcon/>}
                        <p>
                            Wishlist
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

const ProductCard = ({ cardType=1, ...props }: { cardType: number } & ProductCartProps) => {

    if (cardType === 1)
        return <ProductCardType1  {...props} />
    if(cardType===2){
        return <ProductCardType2 {...props} />
    }
    else return (
        <div>
            Card Number Isn't = 1
        </div>
    )
}
export default ProductCard
export {ProductCardType1}