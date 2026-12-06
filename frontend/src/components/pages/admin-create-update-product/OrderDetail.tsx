import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { backendApiUrl } from '../../../utils';
import { OrderDetail, OrderDetailItem, OrderStatus, PaymentStatus } from '../../../types';
import { getOrderById, updateOrderStatus } from '../../../api';
import { DeliveryPopup } from './PrintLabelPopup';
import { OrderList } from 'primereact/orderlist';

// Types (keeping your existing types)
type VariationAttribute = {

};






// Status Badge Components
const StatusBadge: React.FC<{ status: OrderStatus | PaymentStatus; type: 'order' | 'payment' }> = ({ status, type }) => {
  const statusConfig :any = {
    order: {
    cancelled: { color: 'bg-gray-100 text-gray-700 border-gray-300', label: 'Cancelled' },
    pending:   { color: 'bg-yellow-100 text-yellow-700 border-yellow-300', label: 'Pending' },
    shipped:   { color: 'bg-blue-100 text-blue-700 border-blue-300', label: 'Shipped' },
    delivered: { color: 'bg-green-100 text-green-700 border-green-300', label: 'Delivered' },
    returned:  { color: 'bg-red-100 text-red-700 border-red-300', label: 'Returned' },
  },
    payment: {
      pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Pending' },
      paid: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Paid' },
      failed: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Failed' },
      refunded: { color: 'bg-gray-100 text-gray-800 border-gray-200', label: 'Refunded' },
    }
  };
  
  const config  = statusConfig[type][status];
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

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [isDeliveryPopup,setIsDeliveryPopup] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchOrder(id);
  }, [id]);

  async function fetchOrder(orderId: string) {
    setLoading(true);
    try {      
      
      const data: OrderDetail = await getOrderById(orderId)
      setOrder(data);
    } catch (err) {
      console.error(err);
      alert("Failed to load order.");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatuses(payment_status?: PaymentStatus, order_status?: OrderStatus) {
    if (!order) return;
    setUpdating(true);
    
    const body: any = {};
    if (payment_status !== undefined) body.payment_status = payment_status;
    if (order_status !== undefined) body.order_status = order_status;
    
    try {
      
      
      await updateOrderStatus(order.order_id,{order_status,payment_status});
      fetchOrder(order.order_id)
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    } finally {
      setUpdating(false);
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
            onClick={() => navigate(-1)}
            className="btn btn-primary"
          >
            ← Go Back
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
            onClick={() => navigate(-1)}
            className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 mb-6 transition-colors"
          >
            ← Back to Orders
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
            {(order.shipping.admin_shipping_carrier || order.shipping.customer_shipping_carrier) && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-6">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Shipping Information</h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">Customer Selection</h3>
                      {order.shipping.customer_shipping_carrier ? (
                        <div className="space-y-2 text-sm">
                          <p><span className="font-medium">Carrier:</span> {order.shipping.customer_shipping_carrier}</p>
                          <p><span className="font-medium">Service:</span> {order.shipping.customer_shipping_service_name}</p>
                          <p><span className="font-medium">Cost:</span> {formatCurrency(order.shipping.customer_shipping_cost || 0)}</p>
                        </div>
                      ) : (
                        <p className="text-gray-500 text-sm">No customer shipping selection</p>
                      )}
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">Admin Selection</h3>
                      {order.shipping.admin_shipping_carrier ? (
                        <div className="space-y-2 text-sm">
                          <p><span className="font-medium">Carrier:</span> {order.shipping.admin_shipping_carrier}</p>
                          <p><span className="font-medium">Service:</span> {order.shipping.admin_shipping_service_name}</p>
                          <p><span className="font-medium">Cost:</span> {formatCurrency(order.shipping.admin_shipping_cost || 0)}</p>
                          {order.shipping.shipping_label_url && (
                            <a
                              href={order.shipping.shipping_label_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm"
                            >
                              Download Shipping Label
                            </a>
                          )}
                        </div>
                      ) : (
                        <>
                          <p className="text-gray-500 text-sm">No admin shipping selection</p>
                          <button onClick={()=>setIsDeliveryPopup(true) }>Print label</button>
                          <DeliveryPopup isOpen = {isDeliveryPopup} onClose={()=>{setIsDeliveryPopup(false)}} customerChoice={
                            {carrier:order.shipping.customer_shipping_carrier,
                              cost:order.shipping.customer_shipping_cost,
                              service:order.shipping.customer_shipping_service_name + order.shipping.customer_shipping_service_type
                            }
                            }></DeliveryPopup>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Order Summary & Actions */}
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
                <h2 className="text-lg font-semibold text-gray-900">Customer Information</h2>
              </div>
              <div className="p-6 space-y-3 text-sm">
                <div>
                  <span className="font-medium text-gray-900">Name:</span>
                  <p className="text-gray-600">{order.first_name} {order.last_name}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Email:</span>
                  <p className="text-gray-600">{order.email}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Phone:</span>
                  <p className="text-gray-600">{order.phone_number}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-900">Address:</span>
                  <p className="text-gray-600">
                    {order.address_line_1}<br />
                    {order.address_line_2 && <>{order.address_line_2}<br /></>}
                    {order.city}, {order.state} {order.zip_code}<br />
                    {order.country}
                  </p>
                </div>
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
                {order.transaction_id && (
                  <div>
                    <span className="font-medium text-gray-900">Transaction ID:</span>
                    <p className="text-gray-600 font-mono text-xs mt-1">{order.transaction_id}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Status Management */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Update Status</h2>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Status
                  </label>
                  <select
                    value={order.payment_status}
                    onChange={(e) => updateStatuses(e.target.value as PaymentStatus, undefined)}
                    disabled={updating}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Order Status
                  </label>
                  <select
                    value={order.order_status}
                    onChange={(e) => updateStatuses(undefined, e.target.value as OrderStatus)}
                    disabled={updating}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
                  >
                    <option value="pending">Pending</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="returned">Returned</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                {updating && (
                  <div className="text-sm text-blue-600 flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;