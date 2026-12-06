// src/components/Dashboard/SummaryCards.tsx
import React from 'react';
import { DollarSign, Package, Users, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react';
import { DashboardSummary } from './DashboardPage';


interface SummaryCardsProps {
  data: DashboardSummary;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ data }) => {
  const cards = [
    {
      title: 'Total Revenue',
      value: `$${data.total_revenue.toLocaleString()}`,
      icon: <DollarSign className="h-6 w-6 text-green-500" />,
      change: data.monthly_revenue > 0 ? `$${data.monthly_revenue.toLocaleString()} this month` : 'No revenue this month',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
    },
    {
      title: 'Total Orders',
      value: data.total_orders.toLocaleString(),
      icon: <ShoppingCart className="h-6 w-6 text-blue-500" />,
      change: `${data.today_orders} today, ${data.month_orders} this month`,
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
    },
    {
      title: 'Total Products',
      value: data.total_products.toLocaleString(),
      icon: <Package className="h-6 w-6 text-purple-500" />,
      change: `${data.low_stock_products} low stock, ${data.out_of_stock_products} out of stock`,
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
    },
    {
      title: 'Total Users',
      value: data.total_users.toLocaleString(),
      icon: <Users className="h-6 w-6 text-orange-500" />,
      change: `${data.total_reviews} reviews`,
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => (
        <div
          key={index}
          className={`${card.bgColor} border ${card.borderColor} rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-600">{card.title}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
            </div>
            <div className="p-3 rounded-lg bg-white shadow-sm">
              {card.icon}
            </div>
          </div>
          <div className="flex items-center text-sm text-gray-500">
            <TrendingUp className="h-4 w-4 mr-1" />
            <span>{card.change}</span>
          </div>
        </div>
      ))}
    </div>
  );
};