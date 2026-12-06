import NavBar from "../../NavBar";
import {useCart} from "../../../hooks/CartContext";
import {CancelIcon, MinusIcon, PlusIcon} from "../../Icons";
import {currency} from "../../../utils";
import {useEffect, useState} from "react";
import { getEnabledShippingMethods } from "../../../api";
import { useNavigate } from "react-router-dom";
import MyFooter from "../../MyFooter";

export const CartSummary = () => {
    const cart = useCart();
    const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
    const [selectedShippingMethod, setSelectedShippingMethod] = useState<ShippingMethod | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        getEnabledShippingMethods().then((data: ShippingMethod[]) => {
            setShippingMethods(data);
        });
    }, []);

    const subtotal = cart.items.reduce((total, item) => {
        return total + (item.discountPrice || item.price) * item.cartQuantity;
    }, 0);

    return (
        <div className="w-full max-w-md bg-white border border-gray-300 rounded-lg p-6 h-fit">
            <h2 className="text-xl font-semibold mb-6">Cart Summary</h2>

            {/* Shipping Methods */}
            <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-900 mb-4">Shipping Method</h3>
                <div className="space-y-3">
                    {shippingMethods.map((method) => (
                        <div
                            key={method.id}
                            onClick={() => setSelectedShippingMethod(method)}
                            className={`flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-colors ${
                                selectedShippingMethod?.id === method.id
                                    ? "border-black bg-gray-50"
                                    : "border-gray-300 hover:border-gray-400"
                            }`}
                        >
                            <div className="flex items-center space-x-3">
                                <input
                                    type="radio"
                                    value={method.id}
                                    checked={selectedShippingMethod?.id === method.id}
                                    name="shipping-method"
                                    onChange={() => setSelectedShippingMethod(method)}
                                    className="h-4 w-4 text-black border-gray-300 focus:ring-black"
                                />
                                <div>
                                    <p className="text-sm font-medium text-gray-900">{method.name}</p>
                                    <p className="text-xs text-gray-500">Est. {method.estimatedDays}</p>
                                </div>
                            </div>
                            <p className="text-sm font-medium text-gray-900">
                                {currency}{method.basePrice}
                            </p>
                        </div>
                    ))}
                </div>
                <p className="text-xs text-gray-500 mt-3">
                    ⚠️ Shipping options will be updated during checkout
                </p>
            </div>

            {/* Totals */}
            <div className="border-t border-gray-200 pt-4 space-y-3">
                <div className="flex justify-between items-center">
                    <p className="text-sm text-gray-600">Subtotal</p>
                    <span className="text-sm font-medium">{currency}{subtotal}</span>
                </div>
                
                {selectedShippingMethod && (
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-gray-600">Shipping</p>
                        <span className="text-sm font-medium">
                            {currency}{selectedShippingMethod.basePrice}
                        </span>
                    </div>
                )}

                <div className="flex justify-between items-center border-t border-gray-200 pt-3">
                    <p className="text-base font-semibold">Total</p>
                    {selectedShippingMethod ? (
                        <span className="text-base font-semibold">
                            {currency}{subtotal + selectedShippingMethod.basePrice}
                        </span>
                    ) : (
                        <span className="text-sm text-gray-500">Select shipping</span>
                    )}
                </div>
            </div>

            <button
                className="w-full bg-black text-white py-3 px-4 rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed mt-6"
                onClick={() => navigate("/checkout")}
                disabled={!selectedShippingMethod || cart.items.length === 0}
            >
                Checkout
            </button>
        </div>
    );
};

const ProductsTable = () => {
    const cart = useCart();
    
    const goToProductPage = (productId: string | number) => {
        window.location.href = `/product/${productId}`;
    };

    if (cart.items.length === 0) {
        return (
            <div className="flex-1 bg-white border border-gray-300 rounded-lg p-8 text-center">
                <h2 className="text-xl font-semibold mb-4">Your cart is empty</h2>
                <p className="text-gray-600 mb-6">Add some products to get started</p>
                <button
                    onClick={() => window.location.href = "/"}
                    className="bg-black text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                >
                    Continue Shopping
                </button>
            </div>
        );
    }

    return (
        <div className="flex-1 bg-white border border-gray-300 rounded-lg overflow-hidden">
            {/* Desktop Table */}
            <div className="hidden md:block">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-300">
                        <tr>
                            <th className="text-left py-4 px-6 text-sm font-medium text-gray-900">Product</th>
                            <th className="text-center py-4 px-6 text-sm font-medium text-gray-900">Quantity</th>
                            <th className="text-right py-4 px-6 text-sm font-medium text-gray-900">Price</th>
                            <th className="text-right py-4 px-6 text-sm font-medium text-gray-900">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {cart.items.map((product) => (
                            <tr key={`${product.productId}-${product.variationId}`} className="hover:bg-gray-50">
                                {/* Product Info */}
                                <td className="py-4 px-6">
                                    <div className="flex items-center space-x-4">
                                        <img
                                            onClick={() => goToProductPage(product.productId)}
                                            className="w-16 h-16 object-cover rounded border border-gray-300 cursor-pointer hover:opacity-80 transition-opacity"
                                            src={product.thumbnailImage}
                                            alt={product.productName}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p
                                                onClick={() => goToProductPage(product.productId)}
                                                className="text-sm font-medium text-gray-900 cursor-pointer hover:text-gray-700 transition-colors truncate"
                                            >
                                                {product.productName}
                                            </p>
                                            {product.attributes?.map((attribute, index) => (
                                                <p key={index} className="text-xs text-gray-500">
                                                    {attribute.attributeName}: {attribute.value}
                                                </p>
                                            ))}
                                            <button
                                                onClick={() => cart.removeFromCart(product.productId, product.variationId || null)}
                                                className="flex items-center space-x-1 text-xs text-gray-500 hover:text-red-600 transition-colors mt-2"
                                            >
                                                <CancelIcon />
                                                <span>Remove</span>
                                            </button>
                                        </div>
                                    </div>
                                </td>

                                {/* Quantity */}
                                <td className="py-4 px-6">
                                    <div className="flex items-center justify-center space-x-3">
                                        <button
                                            onClick={() => cart.updateCartQuantity(
                                                product.productId,
                                                product.variationId || null,
                                                product.cartQuantity - 1
                                            )}
                                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100 transition-colors"
                                        >
                                            <MinusIcon />
                                        </button>
                                        <span className="w-8 text-center text-sm font-medium">
                                            {product.cartQuantity}
                                        </span>
                                        <button
                                            onClick={() => cart.updateCartQuantity(
                                                product.productId,
                                                product.variationId || null,
                                                product.cartQuantity + 1
                                            )}
                                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100 transition-colors"
                                        >
                                            <PlusIcon />
                                        </button>
                                    </div>
                                </td>

                                {/* Price */}
                                <td className="py-4 px-6 text-right">
                                    <p className="text-sm font-medium text-gray-900">
                                        {currency}{product.discountPrice || product.price}
                                    </p>
                                </td>

                                {/* Subtotal */}
                                <td className="py-4 px-6 text-right">
                                    <p className="text-sm font-medium text-gray-900">
                                        {currency}{(product.discountPrice || product.price) * product.cartQuantity}
                                    </p>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-gray-200">
                {cart.items.map((product) => (
                    <div key={`${product.productId}-${product.variationId}`} className="p-4">
                        <div className="flex space-x-4">
                            <img
                                onClick={() => goToProductPage(product.productId)}
                                className="w-20 h-20 object-cover rounded border border-gray-300 cursor-pointer hover:opacity-80 transition-opacity"
                                src={product.thumbnailImage}
                                alt={product.productName}
                            />
                            <div className="flex-1">
                                <p
                                    onClick={() => goToProductPage(product.productId)}
                                    className="text-sm font-medium text-gray-900 cursor-pointer hover:text-gray-700 transition-colors mb-1"
                                >
                                    {product.productName}
                                </p>
                                {product.attributes?.map((attribute, index) => (
                                    <p key={index} className="text-xs text-gray-500">
                                        {attribute.attributeName}: {attribute.value}
                                    </p>
                                ))}
                                
                                <div className="flex items-center justify-between mt-3">
                                    <div className="flex items-center space-x-3">
                                        <button
                                            onClick={() => cart.updateCartQuantity(
                                                product.productId,
                                                product.variationId || null,
                                                product.cartQuantity - 1
                                            )}
                                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100 transition-colors"
                                        >
                                            <MinusIcon />
                                        </button>
                                        <span className="w-8 text-center text-sm font-medium">
                                            {product.cartQuantity}
                                        </span>
                                        <button
                                            onClick={() => cart.updateCartQuantity(
                                                product.productId,
                                                product.variationId || null,
                                                product.cartQuantity + 1
                                            )}
                                            className="w-8 h-8 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-100 transition-colors"
                                        >
                                            <PlusIcon />
                                        </button>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-gray-900">
                                            {currency}{(product.discountPrice || product.price) * product.cartQuantity}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {currency}{product.discountPrice || product.price} each
                                        </p>
                                    </div>
                                </div>
                                
                                <button
                                    onClick={() => cart.removeFromCart(product.productId, product.variationId || null)}
                                    className="flex items-center space-x-1 text-xs text-gray-500 hover:text-red-600 transition-colors mt-3"
                                >
                                    <CancelIcon />
                                    <span>Remove</span>
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const CartPage = () => {
    return (
        <>
            <NavBar currentPage="cart" />
            <div className="min-h-screen bg-gray-50 py-8">
                <div className="container mx-auto px-4">
                    <h1 className="text-2xl font-bold mb-8">Shopping Cart</h1>
                    <div className="flex flex-col lg:flex-row gap-8">
                        <ProductsTable />
                        <CartSummary />
                    </div>
                </div>
            </div>
            <MyFooter></MyFooter>
        </>
    );
};

interface ShippingMethod {
    id: number;
    name: string;
    type: string;
    basePrice: number;
    estimatedDays: string;
}

export default CartPage;