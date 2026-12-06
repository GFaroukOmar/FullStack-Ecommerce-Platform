import React, { useEffect, useRef, useState } from "react";
import { 
    ShoppingBagIcon, 
    XMarkIcon, 
    MinusIcon, 
    PlusIcon,
    TrashIcon 
} from "@heroicons/react/24/outline";
import { useCart } from "../hooks/CartContext";
import { currency } from "../utils";
import { useNavigate } from "react-router-dom";

const SideCartProductCell = ({ item }: { item: any }) => {
    const cart = useCart();
    const cartQuantityInputRef = useRef<HTMLInputElement>(null);

    const updateCartQuantity = (amount: number) => {
        const newQuantity = (item.cartQuantity || 0) + amount;
        if (newQuantity < 1) return;
        
        cart.updateCartQuantity(
            item.productId,
            item.variationId ?? null,
            newQuantity,
            (newCartQuantity) => {
                if (cartQuantityInputRef.current) {
                    cartQuantityInputRef.current.value = `${newCartQuantity}`;
                }
            }
        );
    };

    const removeFromCart = () => {
        cart.removeFromCart(item.productId, item.variationId ?? null);
    };

    const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const newValue = Math.min(
            Math.max(1, parseInt(e.target.value) || item.cartQuantity || 1),
            item.maxSellingQuantity || item.stockQuantity || 1,
            item.stockQuantity || 1
        );
        cart.updateCartQuantity(
            item.productId,
            item.variationId ?? null,
            newValue,
            () => {}
        );
    };

    const handleInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            (e.target as HTMLInputElement).blur();
        }
    };

    useEffect(() => {
        if (cartQuantityInputRef.current) {
            cartQuantityInputRef.current.value = `${item.cartQuantity}`;
        }
    }, [item.cartQuantity]);

    if (!item) return null;

    const currentPrice = item.discountPrice ?? item.price;
    const totalPrice = currentPrice * item.cartQuantity;

    return (
        <div className="flex gap-3 p-4 border-b border-gray-200 hover:bg-gray-50 transition-colors">
            {/* Product Image */}
            <div className="flex-shrink-0">
                <img 
                    className="w-16 h-16 object-cover rounded-lg"
                    src={item.thumbnailImage}
                    alt={item.productName}
                />
            </div>

            {/* Product Details */}
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900 truncate">
                            {item.productName}
                        </h3>
                        
                        {/* Attributes */}
                        {item.attributes?.map((attr: any, index: number) => (
                            <p 
                                key={index}
                                className="text-xs text-gray-500 mt-1"
                            >
                                {attr.attributeName}: {attr.value}
                            </p>
                        ))}
                        
                        {/* Quantity Controller */}
                        <div className="flex items-center gap-3 mt-3">
                            <div className="flex items-center border border-gray-300 rounded-lg">
                                <button
                                    onClick={() => updateCartQuantity(-1)}
                                    disabled={item.cartQuantity <= 1}
                                    className="p-1 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                >
                                    <MinusIcon className="w-3 h-3" />
                                </button>
                                
                                <input
                                    ref={cartQuantityInputRef}
                                    min={1}
                                    max={Math.min(
                                        item.maxSellingQuantity || item.stockQuantity,
                                        item.stockQuantity
                                    )}
                                    defaultValue={item.cartQuantity}
                                    onBlur={handleInputBlur}
                                    onKeyPress={handleInputKeyPress}
                                    className="w-12 text-center border-0 bg-transparent text-sm focus:outline-none focus:ring-0"
                                    type="number"
                                />
                                
                                <button
                                    onClick={() => updateCartQuantity(1)}
                                    className="p-1 hover:bg-gray-100 transition-colors"
                                >
                                    <PlusIcon className="w-3 h-3" />
                                </button>
                            </div>
                            
                            {/* Remove Button */}
                            <button
                                onClick={removeFromCart}
                                className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 transition-colors"
                            >
                                <TrashIcon className="w-4 h-4" />
                                Remove
                            </button>
                        </div>
                    </div>

                    {/* Pricing */}
                    <div className="text-right flex-shrink-0">
                        <p className="text-sm font-semibold text-gray-900">
                            ${totalPrice.toFixed(2)}
                        </p>
                        {item.discountPrice && (
                            <p className="text-xs text-gray-500 line-through">
                                ${(item.price * item.cartQuantity).toFixed(2)}
                            </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                            ${currentPrice.toFixed(2)} each
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const SideCart = () => {
    const cart = useCart();
    const navigate = useNavigate();
    const totalItems = cart.items.reduce((sum, item) => sum + item.cartQuantity, 0);
    
    const subtotal = cart.items.reduce((total, item) => {
        const price = item.discountPrice ?? item.price;
        return total + (price * item.cartQuantity);
    }, 0);

    return (
        <>
            {/* Cart Icon */}
            <div className="fixed top-20 right-4 z-50">
                <button
                    onClick={() => cart.toggleCart()}
                    className="relative p-3 bg-black text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
                >
                    <ShoppingBagIcon className="w-6 h-6" />
                    {totalItems > 0 && (
                        <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
                            {totalItems > 99 ? '99+' : totalItems}
                        </div>
                    )}
                </button>
            </div>

            {/* Overlay */}
            {cart.visible && (
                <div 
                    onClick={() => cart.toggleCart(false)}
                    className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300"
                />
            )}

            {/* Cart Panel */}
            <div className={`overflow-auto fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out ${
                cart.visible ? 'translate-x-0' : 'translate-x-full'
            }`}>
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900">
                        Your Cart ({totalItems})
                    </h2>
                    <button
                        onClick={() => cart.toggleCart(false)}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <XMarkIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Cart Items - Scrollable Area */}
                <div className="flex flex-col h-full">
                    <div className="flex-1 overflow-y-auto">
                        {cart.items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-gray-500 p-8">
                                <ShoppingBagIcon className="w-16 h-16 mb-4 opacity-50" />
                                <p className="text-lg font-medium mb-2">Your cart is empty</p>
                                <p className="text-sm text-center">Add some items to get started</p>
                            </div>
                        ) : (
                            <div className="max-h-full">
                                {cart.items.map((item, index) => (
                                    <SideCartProductCell
                                        key={`${item.productId}-${item.variationId ?? 'base'}-${index}`}
                                        item={item}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer - Only show when there are items */}
                    {cart.items.length > 0 && (
                        <div className="border-t border-gray-200 p-6 bg-white">
                            {/* Subtotal */}
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-sm font-medium text-gray-600">Subtotal</span>
                                <span className="text-lg font-semibold text-gray-900">
                                    ${subtotal.toFixed(2)}{currency}
                                </span>
                            </div>

                            {/* Buttons */}
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => {
                                        navigate("/cart");
                                        cart.toggleCart(false);
                                    }}
                                    className="w-full bg-white border border-gray-300 text-gray-900 py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                                >
                                    View Cart
                                </button>
                                <button
                                    onClick={() => {
                                        navigate("/checkout");
                                        cart.toggleCart(false);
                                    }}
                                    className="w-full bg-black text-white py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors font-medium"
                                >
                                    Checkout
                                </button>
                            </div>

                            {/* Shipping Notice */}
                            <p className="text-xs text-gray-500 text-center mt-4">
                                Free shipping on orders over $50
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default SideCart;