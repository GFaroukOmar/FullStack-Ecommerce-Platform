import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CartProduct } from '../types';
let debounce = require('lodash.debounce');

// Interface definitions


interface Cart {
    items: CartProduct[];
    visible: boolean;
    totalItems: number;
    totalPrice: number;
}

interface CartContextType extends Cart {
    addToCart: (product: CartProduct) => void;
    updateCartQuantity: (productId: number, variationId: number | null, quantity: number,callback?: (newQuantity: number) => void   ) => void;
    removeFromCart: (productId: number, variationId: number | null) => void;
    toggleCart: (visible?: boolean) => void;
    syncCartWithServer: () => Promise<void>;
    setCart:Function;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // Initialize from localStorage
    const [cart, setCart] = useState<Cart>(() => {
        const savedCart = typeof window !== 'undefined' ? localStorage.getItem('cart') : null;
        return savedCart ? JSON.parse(savedCart) : {
            items: [],
            visible: false,
            totalItems: 0,
            totalPrice: 0,
        };
    });
// Save to localStorage on changes
    useEffect(() => {
        localStorage.setItem('cart', JSON.stringify(cart));
    }, [cart]);

    // Memoize these helper functions
    const getProductKey = useCallback((productId: number, variationId: number | null) =>
        `${productId}-${variationId ?? 'base'}`, []);

    const calculateTotals = useCallback((cart: Cart): Cart => {
        const totalItems = cart.items.reduce((sum, item) => sum + item.cartQuantity, 0);
        const totalPrice = cart.items.reduce((sum, item) => {
            const price = item.discountPrice !== undefined && item.discountPrice < item.price
                ? item.discountPrice
                : item.price;
            return sum + (price * item.cartQuantity);
        }, 0);

        return { ...cart, totalItems, totalPrice };
    }, []);

    // Sync cart with server
    const syncCartWithServer = useCallback(async () => {
        if (cart.items.length===0) return
        console.log("cart sync with server is called !")

        try {
            const productIds = cart.items.map(item => ({
                productId: item.productId,
                variationId: item.variationId ?? null,
            }));

            const response = await fetch('/api/products/latest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ products: productIds }),
            });

            if (!response.ok) throw new Error('Failed to fetch latest product data');


            // const serverProducts: CartProduct[] = await response.json();
            const serverProducts = cart.items.map(i=>({...i,price:i.price+1}))

            setCart(prev => {
                const updatedItems = prev.items
                    .map(item => {
                        const serverProduct = serverProducts.find(
                            p => p.productId === item.productId && p.variationId === item.variationId
                        );
                        return serverProduct ? { ...item, ...serverProduct } : null;
                    })
                    .filter(Boolean) as CartProduct[];

                return calculateTotals({ ...prev, items: updatedItems });
            });
        } catch (error) {
            console.error('Failed to sync cart with server:', error);
        }
    }, [cart.items, calculateTotals]);

    // Debounced sync function
    // const debouncedSyncRef = useRef(debounce(syncCartWithServer, 1000));


    // Cart actions
    const addToCart = useCallback((product: CartProduct) => {
        console.log("adding to cart from the cart context:",product)

        if (!product.variationId && productHasVariations(product.productId) && !product.attributes) {
            throw new Error('This product requires a variation selection/attributes');
        }

        setCart(prev => {
            const key = getProductKey(product.productId, product.variationId ?? null);
            const existingIndex = prev.items.findIndex(item =>
                getProductKey(item.productId, item.variationId ?? null) === key
            );

            if (existingIndex > -1) {
                const updatedItems = [...prev.items];
                const existingItem = updatedItems[existingIndex];
                let newQuantity : number = existingItem.cartQuantity + product.cartQuantity;
                if(!existingItem.maxSellingQuantity)
                    newQuantity = Math.min(newQuantity, existingItem.stockQuantity)
                else
                    newQuantity = Math.min(newQuantity, existingItem.stockQuantity,existingItem.maxSellingQuantity)
                updatedItems[existingIndex] = {
                    ...existingItem,
                    cartQuantity: newQuantity,
                };

                return calculateTotals({ ...prev, items: updatedItems });
            }

            return calculateTotals({
                ...prev,
                items: [...prev.items, { ...product, cartQuantity: 1, variationId: product.variationId ?? null }]
            });
        });
    }, [getProductKey, calculateTotals]);

    const updateCartQuantity = useCallback((productId: number, variationId: number | null, newQuantity: number,
                                        callback?: (newQuantity: number) => void ) => {
        setCart(prev => {
            const key = getProductKey(productId, variationId);
            const updatedItems = prev.items
                .map(item => {
                    if (getProductKey(item.productId, item.variationId ?? null) === key) {
                        let cartQuantity:number;
                        if(!item.maxSellingQuantity)
                            cartQuantity=Math.min(
                                Math.max(newQuantity, 1),
                                item.stockQuantity
                            );
                        else
                            cartQuantity=Math.min(
                            Math.max(newQuantity, 1),
                            item.maxSellingQuantity,
                            item.stockQuantity
                        );
                        callback && callback(cartQuantity as number)
                        return { ...item, cartQuantity };
                    }
                    return item;
                })
                .filter(item => item.cartQuantity > 0);

            return calculateTotals({ ...prev, items: updatedItems });
        });
    }, [getProductKey, calculateTotals]);

    const removeFromCart = useCallback((productId: number, variationId: number | null = null) => {
        setCart(prev => {
            const key = getProductKey(productId, variationId);
            const updatedItems = prev.items.filter(
                item => getProductKey(item.productId, item.variationId ?? null) !== key
            );
            return calculateTotals({ ...prev, items: updatedItems });
        });
    }, [getProductKey, calculateTotals]);

    const toggleCart = useCallback((visible:number|boolean=1) => {
        if(typeof visible === "boolean")
            setCart(prev => ({ ...prev, visible }));
        else
            setCart(prev => ({ ...prev, visible: !prev.visible }));
    }, []);

    // useEffect(() => {
    //     debouncedSyncRef.current = debounce(syncCartWithServer, 1000);
    //     return () => debouncedSyncRef.current.cancel();
    // }, [syncCartWithServer]);

    // Visibility change handler
    // useEffect(() => {
    //     const handleVisibilityChange = () => {
    //         if (document.visibilityState === 'visible') {
    //             debouncedSyncRef.current();
    //         }
    //     };

        // document.addEventListener('visibilitychange', handleVisibilityChange);
        // return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    // }, []);

    return (
        <CartContext.Provider value={{
            ...cart,
            addToCart,
            updateCartQuantity,
            removeFromCart,
            toggleCart,
            syncCartWithServer,
            setCart
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);

// Implementation note: This should be implemented based on your product data
function productHasVariations(productId: number): boolean {
    // Add actual implementation logic here
    return false;
}