// ThankYouPage.tsx
import React, { useEffect, useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCart } from '../../../hooks/CartContext';
import { UserContext } from '../../../hooks/UserContext';

interface ThankYouPageProps {
  // Props can be extended if needed
}

const ThankYouPage: React.FC<ThankYouPageProps> = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { items, removeFromCart, setCart } = useCart()
  const { isAuthenticated } = useContext(UserContext);

  // Get order details from URL params
  const orderId = searchParams.get('orderId');
  const amount = searchParams.get('amount');
  const currency = searchParams.get('currency');

  useEffect(() => {
    // Clear cart when component mounts
    const clearCart = () => {
      // setCart({ items: [], visible: false, totalItems: 0, totalPrice: 0 });
    };

    clearCart();
  }, [setCart]);

  const handleOkayClick = () => {
    setCart({ items: [], visible: false, totalItems: 0, totalPrice: 0 });
    navigate('/');
  };

  const formatPrice = (price: number) => {
    // Format number with proper decimal places but without currency symbol
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  };

  const getCurrencySymbol = () => {
    // Return currency as-is without any formatting
    return currency || 'USD';
  };

  const displayPrice = (price: number) => {
    return `${formatPrice(price)} ${getCurrencySymbol()}`;
  };

  return (
    <div className="min-h-screen bg-white py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-black mb-2">
            Thank You for Your Order!
          </h1>
          <p className="text-gray-600">
            Your order has been successfully placed.
          </p>
        </div>

        {/* Order Summary */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm mb-6">
          {/* Order Details */}
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-black mb-4">
              Order Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Order ID</p>
                <p className="font-medium text-black">{orderId || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-600">Total Amount</p>
                <p className="font-medium text-black">
                  {amount ? `${formatPrice(parseFloat(amount))} ${currency}` : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Currency</p>
                <p className="font-medium text-black">{currency || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Authentication Message */}
          {!isAuthenticated && (
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <div className="text-center">
                <p className="text-gray-600 mb-2">
                  Please login or register to track your orders.
                </p>
                <p className="text-sm text-gray-500">
                  This order is saved to your order email.
                </p>
                <div className="mt-4 flex justify-center space-x-4">
                  <button
                    onClick={() => navigate('/login')}
                    className="px-4 py-2 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => navigate('/register')}
                    className="px-4 py-2 border border-black text-black text-sm font-medium rounded hover:bg-gray-50 transition-colors"
                  >
                    Register
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Products Table */}
          <div className="p-6">
            <h2 className="text-xl font-semibold text-black mb-4">
              Ordered Items
            </h2>
            {items.length === 0 ? (
              <p className="text-gray-600 text-center py-4">
                No items in order
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Product
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Price
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Quantity
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={`${item.productId}-${item.variationId}`} className="border-b border-gray-100">
                        <td className="py-4 px-4">
                          <div className="flex items-center">
                            <img
                              src={item.thumbnailImage}
                              alt={item.productName}
                              className="w-12 h-12 object-cover rounded mr-4"
                            />
                            <div>
                              <p className="font-medium text-black text-sm">
                                {item.productName}
                              </p>
                              {item.attributes && item.attributes.length > 0 && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {item.attributes.map((attr, index) => (
                                    <span key={index}>
                                      {attr.attributeName}: {attr.value}
                                      {index < item.attributes!.length - 1 ? ', ' : ''}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm text-black">
                          {item.discountPrice ? (
                            <div>
                              <span className="text-gray-500 line-through mr-2">
                                {displayPrice(item.price)}
                              </span>
                              <span>{displayPrice(item.discountPrice)}</span>
                            </div>
                          ) : (
                            displayPrice(item.price)
                          )}
                        </td>
                        <td className="py-4 px-4 text-sm text-black">
                          {item.cartQuantity}
                        </td>
                        <td className="py-4 px-4 text-sm text-black text-right">
                          {displayPrice(
                            (item.discountPrice || item.price) * item.cartQuantity
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Action Button */}
        <div className="text-center">
          <button
            onClick={handleOkayClick}
            className="px-8 py-3 bg-black text-white font-medium rounded hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export default ThankYouPage;