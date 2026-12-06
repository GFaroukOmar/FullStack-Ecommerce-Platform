// src/types/dashboard.ts

import { 
  DollarSign, 
  Package, 
  Users, 
  ShoppingCart, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  PackageX,

  Calendar,
  CreditCard,
  Truck,
  CheckCircle,
  Clock
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { format } from 'date-fns';

import React, { useState, useEffect } from 'react';
import { RefreshCw, Loader2, X, Search, Menu, MenuIcon, Bell, ChevronDown } from 'lucide-react';
import { StatusCharts } from './StatusCharts';
import { SalesChart } from './SalesChart';
import { SummaryCards } from './SummaryCards';
import { RecentOrders } from './RecentOrders';
import { TopProducts } from './TopProducts';
import { backendApiUrl } from '../../../../utils';
export interface DashboardSummary {
  total_orders: number;
  total_products: number;
  total_users: number;
  total_reviews: number;
  today_orders: number;
  month_orders: number;
  total_revenue: number;
  monthly_revenue: number;
  today_revenue: number;
  low_stock_products: number;
  out_of_stock_products: number;
}

export interface OrderStatusBreakdown {
  [key: string]: number;
}

export interface PaymentMethodBreakdown {
  [key: string]: number;
}

export interface RecentOrder {
  order_id: string;
  customer_name: string;
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
  items_count: number;
}

export interface SalesDataPoint {
  date: string;
  label: string;
  orders: number;
  revenue: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  price: number;
  total_sold: number;
  total_revenue: number;
}

export interface DashboardMetrics {
  summary: DashboardSummary;
  order_status_breakdown: OrderStatusBreakdown;
  payment_method_breakdown: PaymentMethodBreakdown;
  recent_orders: RecentOrder[];
  sales_over_time: {
    period: string;
    data: SalesDataPoint[];
  };
  top_products: TopProduct[];
}

// src/pages/admin/DashboardPage.tsx


export const DashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState('month');

  const fetchDashboardData = async () => {
    try {
      const response = await fetch(backendApiUrl+'/admin/dashboard/metrics');
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      const data = await response.json();
      setMetrics(data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Failed to load dashboard</h2>
          <button
            onClick={handleRefresh}
            className="mt-4 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 flex items-center mx-auto"
          >
            <RefreshCw className="h-5 w-5 mr-2" />
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  const { summary, order_status_breakdown, payment_method_breakdown, recent_orders, sales_over_time, top_products } = metrics;

  // Prepare chart data
  const orderStatusData = Object.entries(order_status_breakdown).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
    color: {
      pending: '#F59E0B',
      processing: '#3B82F6',
      shipped: '#8B5CF6',
      delivered: '#10B981',
      returned: '#EF4444',
      cancelled: '#6B7280'
    }[name] || '#6B7280'
  }));

  const paymentMethodData = Object.entries(payment_method_breakdown).map(([name, value]) => ({
    name: name.toUpperCase(),
    value,
    color: {
      stripe: '#6366F1',
      cod: '#F59E0B',
      paypal: '#2563EB'
    }[name] || '#6B7280'
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Dashboard Overview</h1>
              <p className="text-gray-600 mt-2 text-lg">
                Welcome back! Store performance summary for {format(new Date(), 'MMMM d, yyyy')}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-gray-100 rounded-lg px-4 py-2">
                <Calendar className="h-5 w-5 text-gray-600" />
                <select 
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-gray-700 font-medium"
                >
                  <option value="day">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                </select>
              </div>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="flex items-center px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-5 w-5 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>

        {/* Main Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Revenue Card */}
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <DollarSign className="h-10 w-10 opacity-90" />
              <TrendingUp className="h-6 w-6" />
            </div>
            <p className="text-blue-100 mb-1">Total Revenue</p>
            <h3 className="text-3xl font-bold mb-2">{formatCurrency(summary.total_revenue)}</h3>
            <div className="flex items-center text-blue-100 text-sm">
              <span className="mr-2">This month:</span>
              <span className="font-semibold">{formatCurrency(summary.monthly_revenue)}</span>
            </div>
          </div>

          {/* Orders Card */}
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <ShoppingCart className="h-10 w-10 opacity-90" />
              <div className="flex items-center">
                {summary.today_orders > 0 && <TrendingUp className="h-6 w-6 mr-1" />}
                <span className="text-lg font-bold">+{summary.today_orders}</span>
              </div>
            </div>
            <p className="text-green-100 mb-1">Total Orders</p>
            <h3 className="text-3xl font-bold mb-2">{formatNumber(summary.total_orders)}</h3>
            <div className="flex items-center text-green-100 text-sm">
              <span className="mr-2">This month:</span>
              <span className="font-semibold">{formatNumber(summary.month_orders)} orders</span>
            </div>
          </div>

          {/* Products Card */}
          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <Package className="h-10 w-10 opacity-90" />
              <div className="flex items-center space-x-2">
                {summary.low_stock_products > 0 && (
                  <AlertTriangle className="h-5 w-5 text-yellow-300" />
                )}
                {summary.out_of_stock_products > 0 && (
                  <PackageX className="h-5 w-5 text-red-300" />
                )}
              </div>
            </div>
            <p className="text-purple-100 mb-1">Total Products</p>
            <h3 className="text-3xl font-bold mb-2">{formatNumber(summary.total_products)}</h3>
            <div className="text-purple-100 text-sm">
              <div className="flex justify-between">
                <span>Low stock:</span>
                <span className="font-semibold">{summary.low_stock_products}</span>
              </div>
              <div className="flex justify-between">
                <span>Out of stock:</span>
                <span className="font-semibold">{summary.out_of_stock_products}</span>
              </div>
            </div>
          </div>

          {/* Users Card */}
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl shadow-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <Users className="h-10 w-10 opacity-90" />
              <TrendingUp className="h-6 w-6" />
            </div>
            <p className="text-orange-100 mb-1">Total Users</p>
            <h3 className="text-3xl font-bold mb-2">{formatNumber(summary.total_users)}</h3>
            <div className="flex items-center text-orange-100 text-sm">
              <span className="mr-2">Total reviews:</span>
              <span className="font-semibold">{formatNumber(summary.total_reviews)}</span>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sales Chart */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-6 h-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Sales Performance</h2>
                <div className="flex items-center space-x-2 text-sm">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                    <span className="text-gray-600">Revenue</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    <span className="text-gray-600">Orders</span>
                  </div>
                </div>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sales_over_time.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" />
                    <XAxis 
                      dataKey="label" 
                      stroke="#666" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      yAxisId="left"
                      stroke="#666" 
                      fontSize={12}
                      tickFormatter={(value) => `$${value}`}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      stroke="#666" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(value: any, name: string) => {
                        if (name === 'revenue') return [`$${Number(value).toLocaleString()}`, 'Revenue'];
                        return [value, 'Orders'];
                      }}
                      labelStyle={{ fontWeight: 'bold' }}
                      contentStyle={{ 
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb'
                      }}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="revenue"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                      name="Revenue"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="orders"
                      stroke="#10b981"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                      name="Orders"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Order Status & Payment Methods */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Order Status</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={orderStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {orderStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => [value, 'Orders']}
                      contentStyle={{ 
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                {orderStatusData.map((item, index) => (
                  <div key={index} className="flex items-center">
                    <div 
                      className="w-3 h-3 rounded-full mr-2" 
                      style={{ backgroundColor: item.color }}
                    ></div>
                    <span className="text-sm text-gray-600">{item.name}</span>
                    <span className="ml-auto font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Payment Methods</h2>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paymentMethodData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#666" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#666" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      formatter={(value) => [value, 'Orders']}
                      contentStyle={{ 
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb'
                      }}
                    />
                    <Bar 
                      dataKey="value" 
                      radius={[4, 4, 0, 0]}
                      name="Orders"
                    >
                      {paymentMethodData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center space-x-6 mt-4">
                {paymentMethodData.map((item, index) => (
                  <div key={index} className="text-center">
                    <div className="font-bold text-lg">{item.value}</div>
                    <div className="text-sm text-gray-500">{item.name}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Orders & Top Products */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">Recent Orders</h2>
              <p className="text-gray-600 mt-1">Latest 10 orders from your store</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Order ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recent_orders.map((order) => (
                    <tr key={order.order_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-blue-600">#{order.order_id}</div>
                        <div className="text-sm text-gray-500">
                          {format(new Date(order.created_at), 'MMM d, HH:mm')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{order.customer_name}</div>
                        <div className="text-sm text-gray-500">{order.items_count} items</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-bold text-gray-900">${order.total.toFixed(2)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                          order.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                          order.status === 'shipped' ? 'bg-purple-100 text-purple-800' :
                          order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {order.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                          {order.status === 'processing' && <Package className="h-3 w-3 mr-1" />}
                          {order.status === 'shipped' && <Truck className="h-3 w-3 mr-1" />}
                          {order.status === 'delivered' && <CheckCircle className="h-3 w-3 mr-1" />}
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">Top Selling Products</h2>
              <p className="text-gray-600 mt-1">Best performing products by revenue</p>
            </div>
            <div className="divide-y divide-gray-100">
              {top_products.slice(0, 5).map((product, index) => (
                <div key={product.product_id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center">
                      <span className="font-bold text-blue-600 text-lg">{index + 1}</span>
                    </div>
                    <div className="ml-4 flex-1">
                      <h4 className="font-semibold text-gray-900">{product.product_name}</h4>
                      <p className="text-sm text-gray-500">${product.price.toFixed(2)} each</p>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-gray-900">{product.total_sold} sold</div>
                      <div className="text-lg font-bold text-blue-600">${product.total_revenue.toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-sm text-gray-500 mb-1">
                      <span>Revenue</span>
                      <span className="font-medium">${product.total_revenue.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full"
                        style={{ 
                          width: `${Math.min((product.total_revenue / (top_products[0]?.total_revenue || 1)) * 100, 100)}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Stats Footer */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center">
              <div className="p-2 bg-blue-50 rounded-lg">
                <CreditCard className="h-5 w-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Avg. Order Value</p>
                <p className="text-lg font-bold text-gray-900">
                  ${summary.total_orders > 0 ? (summary.total_revenue / summary.total_orders).toFixed(2) : '0.00'}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center">
              <div className="p-2 bg-green-50 rounded-lg">
                <ShoppingCart className="h-5 w-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Conversion Rate</p>
                <p className="text-lg font-bold text-gray-900">
                  {summary.total_users > 0 ? ((summary.total_orders / summary.total_users) * 100).toFixed(1) : '0.0'}%
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center">
              <div className="p-2 bg-purple-50 rounded-lg">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Customer Satisfaction</p>
                <p className="text-lg font-bold text-gray-900">4.8/5</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center">
              <div className="p-2 bg-orange-50 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-gray-500">Return Rate</p>
                <p className="text-lg font-bold text-gray-900">1.5%</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};