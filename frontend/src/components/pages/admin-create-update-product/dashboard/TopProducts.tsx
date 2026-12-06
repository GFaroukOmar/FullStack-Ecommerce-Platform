// src/components/Dashboard/TopProducts.tsx
import React from 'react';
import { TrendingUp, DollarSign, Package } from 'lucide-react';

import { TopProduct } from './DashboardPage';
interface TopProductsProps {
  products: TopProduct[];
}

export const TopProducts: React.FC<TopProductsProps> = ({ products }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
        <p className="text-sm text-gray-600 mt-1">Best performing products by sales</p>
      </div>
      <div className="divide-y divide-gray-200">
        {products.map((product, index) => (
          <div key={product.product_id} className="p-6 hover:bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="flex-shrink-0 h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Package className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <h4 className="text-sm font-medium text-gray-900">{product.product_name}</h4>
                  <p className="text-sm text-gray-500">${product.price.toFixed(2)} each</p>
                </div>
              </div>
              <div className="flex items-center space-x-6">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{product.total_sold} sold</p>
                  <p className="text-sm text-gray-500">Total sold</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">${product.total_revenue.toLocaleString()}</p>
                  <p className="text-sm text-gray-500">Revenue</p>
                </div>
                <div className="flex items-center text-green-600">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  <span className="text-sm font-medium">
                    {product.total_sold > 0 ? Math.round(product.total_revenue / product.total_sold) : 0} avg
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};