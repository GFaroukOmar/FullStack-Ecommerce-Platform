// src/components/Dashboard/Charts/StatusCharts.tsx
import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { OrderStatusBreakdown, PaymentMethodBreakdown } from './DashboardPage';


interface StatusChartsProps {
  orderStatus: OrderStatusBreakdown;
  paymentMethods: PaymentMethodBreakdown;
}

export const StatusCharts: React.FC<StatusChartsProps> = ({ orderStatus, paymentMethods }) => {
  const statusColors = {
    pending: '#fbbf24',
    processing: '#3b82f6',
    shipped: '#8b5cf6',
    delivered: '#10b981',
    returned: '#ef4444',
    cancelled: '#6b7280',
  };

  const paymentColors = {
    stripe: '#6366f1',
    cod: '#f59e0b',
    paypal: '#3b82f6',
  };

  const orderData = Object.entries(orderStatus).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
    color: statusColors[name as keyof typeof statusColors] || '#6b7280',
  }));

  const paymentData = Object.entries(paymentMethods).map(([name, value]) => ({
    name: name.toUpperCase(),
    value,
    color: paymentColors[name as keyof typeof paymentColors] || '#6b7280',
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Order Status Pie Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status Distribution</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={orderData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent || 0 * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {orderData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [value, 'Orders']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Payment Methods Bar Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Methods</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paymentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" stroke="#666" fontSize={12} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip formatter={(value) => [value, 'Orders']} />
              <Legend />
              <Bar dataKey="value" name="Orders">
                {paymentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};