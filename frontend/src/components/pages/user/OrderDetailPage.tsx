import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { backendApiUrl } from '../../../utils';
import { OrderDetail, OrderDetailItem, OrderStatus, PaymentStatus } from '../../../types';
import { getUserOrderById } from '../../../api';



// Status Badge Components
const StatusBadge: React.FC<{ status: OrderStatus | PaymentStatus; type: 'order' | 'payment' }> = ({ status, type }) => {
  const statusConfig: any = {
    order: {
      cancelled: { color: 'bg-gray-100 text-gray-700 border-gray-300', label: 'Cancelled' },
      pending: { color: 'bg-yellow-100 text-yellow-700 border-yellow-300', label: 'Pending' },
      shipped: { color: 'bg-blue-100 text-blue-700 border-blue-300', label: 'Shipped' },
      delivered: { color: 'bg-green-100 text-green-700 border-green-300', label: 'Delivered' },
      returned: { color: 'bg-red-100 text-red-700 border-red-300', label: 'Returned' },
    },
    payment: {
      pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
      paid: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Paid' },
      failed: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Failed' },
      refunded: { color: 'bg-gray-100 text-gray-800 border-gray-200', label: 'Refunded' },
    }
  };
  
  const config = statusConfig[type][status];
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${config?.color}`}>
      {config?.label}
    </span>
  );
};

// Payment Method Display
const PaymentMethodDisplay: React.FC<{ method: string }> = ({ method }) => {
  const methods = {
    paypal: { label: 'PayPal', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    cod: { label: 'Cash on Delivery', color: 'bg-green-50 text-green-700 border-green-200' },
    stripe: { label: 'Stripe', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  };

  const config = methods[method as keyof typeof methods] || { label: method, color: 'bg-gray-50 text-gray-700 border-gray-200' };
  
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${config?.color}`}>
      {config?.label}
    </span>
  );
};

// Loading Skeleton
const LoadingSkeleton: React.FC = () => (
  <div className="animate-pulse">
    <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-gray-200 h-32 rounded"></div>
        ))}
      </div>
      <div className="space-y-4">
        <div className="bg-gray-200 h-48 rounded"></div>
        <div className="bg-gray-200 h-32 rounded"></div>
      </div>
    </div>
  </div>
);

const MyOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetchOrder(id);
  }, [id]);

  async function fetchOrder(orderId: string) {
    setLoading(true);
    try {      
      const data: OrderDetail = await getUserOrderById(orderId); // Client-specific API call
      setOrder(data);
    } catch (err) {
      console.error(err);
      alert("Failed to load order.");
    } finally {
      setLoading(false);
    }
  }

  function getItemImage(item: OrderDetailItem) {
    if (item.variation?.media_url) {
      return backendApiUrl + "/" + item.variation.media_url;
    }
    const pattern = item.variation?.attributes.find((a) => a.type === "pattern");
    if (pattern?.media_url) {
      return backendApiUrl + "/" + pattern.media_url;
    }
    return backendApiUrl + "/" + item.media_url;
  }

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LoadingSkeleton />
      </div>
    </div>
  );

  if (!order) return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Order Not Found</h1>
          <button
            onClick={() => navigate('/user/my-orders')}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            ← Back to My Orders
          </button>
        </div>
      </div>
    </div>
  );

  const subtotal = order.items.reduce((sum, item) => sum + item.total_price, 0);
  const shippingCost = order.shipping.customer_shipping_cost || 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/user/my-orders')}
            className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 mb-6 transition-colors"
          >
            ← Back to My Orders
          </button>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Order #{order.order_id}</h1>
              <p className="text-gray-600 mt-1">Placed on {formatDate(order.created_at)}</p>
            </div>
            <div className="mt-4 sm:mt-0 flex flex-wrap gap-3">
              <StatusBadge status={order.order_status} type="order" />
              <StatusBadge status={order.payment_status} type="payment" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Order Items */}
          <div className="lg:col-span-2">
            {/* Order Items Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Order Items</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {order.items.map((item, index) => (
                  <div key={index} className="p-6 flex flex-col sm:flex-row gap-4">
                    <div className="flex-shrink-0">
                      <img
                        src={getItemImage(item)}
                        alt={item.product_name}
                        className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-medium text-gray-900 truncate">
                        {item.product_name}
                      </h3>
                      
                      {item.variation?.attributes && item.variation.attributes.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {item.variation.attributes.map((attr, i) => (
                            <div key={i} className="flex items-center text-sm text-gray-600">
                              <span className="font-medium">{attr.attribute}:</span>
                              {attr.type === "label" && (
                                <span className="ml-1">{attr.value}</span>
                              )}
                              {attr.type === "color" && attr.color_code && (
                                <span
                                  className="ml-2 w-4 h-4 rounded-full border border-gray-300"
                                  style={{ backgroundColor: attr.color_code }}
                                  title={attr.value}
                                />
                              )}
                              {attr.type === "pattern" && attr.media_url && (
                                <img
                                  src={backendApiUrl + "/" + attr.media_url}
                                  alt={attr.value}
                                  className="ml-2 w-6 h-6 object-cover rounded border border-gray-300"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <div className="mt-3 flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                          Qty: {item.quantity}
                        </div>
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(item.unit_price)} × {item.quantity} = {formatCurrency(item.total_price)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Information */}
            {order.shipping.customer_shipping_carrier && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Shipping Information</h2>
                </div>
                <div className="p-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-2">Selected Shipping</h3>
                      <div className="space-y-2 text-sm">
                        <p><span className="font-medium">Carrier:</span> {order.shipping.customer_shipping_carrier}</p>
                        <p><span className="font-medium">Service:</span> {order.shipping.customer_shipping_service_name}</p>
                        <p><span className="font-medium">Cost:</span> {formatCurrency(order.shipping.customer_shipping_cost || 0)}</p>
                      </div>
                    </div>
                    
                    {order.shipping.admin_shipping_carrier && (
                      <div className="pt-4 border-t border-gray-200">
                        <h3 className="text-sm font-medium text-gray-900 mb-2">Shipping Update</h3>
                        <div className="space-y-2 text-sm">
                          <p><span className="font-medium">Actual Carrier:</span> {order.shipping.admin_shipping_carrier}</p>
                          <p><span className="font-medium">Service:</span> {order.shipping.admin_shipping_service_name}</p>
                          {/* {order.shipping.tracking_number && (
                            <p>
                              <span className="font-medium">Tracking Number:</span>{' '}
                              <a 
                                href={`https://www.${order.shipping.admin_shipping_carrier?.toLowerCase()}.com/tracking?tracknum=${order.shipping.tracking_number}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 hover:underline"
                              >
                                {order.shipping.tracking_number}
                              </a>
                            </p>
                          )} */}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Order Summary & Customer Info */}
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Order Summary</h2>
              </div>
              <div className="p-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping</span>
                  <span className="font-medium">{formatCurrency(shippingCost)}</span>
                </div>
                {order.shipping.shipping_cost_difference && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping Adjustment</span>
                    <span className={`font-medium ${order.shipping.shipping_cost_difference > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {formatCurrency(order.shipping.shipping_cost_difference)}
                    </span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3 flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(order.total)}</span>
                </div>
              </div>
            </div>

            {/* Customer Information */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Shipping Address</h2>
              </div>
              <div className="p-6 space-y-3 text-sm">
                <div>
                  <p className="text-gray-600">
                    {order.first_name} {order.last_name}<br />
                    {order.address_line_1}<br />
                    {order.address_line_2 && <>{order.address_line_2}<br /></>}
                    {order.city}, {order.state} {order.zip_code}<br />
                    {order.country}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Email:</span>
                  <p className="text-gray-600">{order.email}</p>
                </div>
                {order.phone_number && (
                  <div>
                    <span className="font-medium text-gray-900">Phone:</span>
                    <p className="text-gray-600">{order.phone_number}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Information */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Payment Information</h2>
              </div>
              <div className="p-6 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-900">Method:</span>
                  <PaymentMethodDisplay method={order.payment_method} />
                </div>
                <div>
                  <span className="font-medium text-gray-900">Status:</span>
                  <div className="mt-1">
                    <StatusBadge status={order.payment_status} type="payment" />
                  </div>
                </div>
                {/* Note: Transaction ID is hidden for client view as requested */}
              </div>
            </div>

            {/* Support Section */}
            <div className="bg-blue-50 rounded-lg border border-blue-200 p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">Need Help?</h3>
              <p className="text-blue-800 text-sm mb-4">
                If you have questions about your order or need to make changes, please contact our support team.
              </p>
              {/* <a
                href="/contact"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                Contact Support
              </a> */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyOrderDetailPage;