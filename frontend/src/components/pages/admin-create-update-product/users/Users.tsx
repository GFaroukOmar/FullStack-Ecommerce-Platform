// src/pages/admin/UsersPage.tsx
import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  ChevronDown, 
  ChevronUp,
  Mail,
  ShoppingBag,
  DollarSign,
  Calendar,
  Eye,
  MoreVertical,
  RefreshCw,
  Download,
  UserPlus,
  TrendingUp,
  Users as UsersIcon,
  Package,
  Star,
  MessageSquare,
  Trash2,
  CheckCircle,
  XCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2
} from 'lucide-react';

import { format } from 'date-fns';
import { backendApiUrl } from '../../../../utils';

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<UsersSummary | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 1
  });
  const [filters, setFilters] = useState({
    search: '',
    sortBy: 'created_at',
    sortOrder: 'desc'
  });
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sort_by: filters.sortBy,
        sort_order: filters.sortOrder,
        ...(filters.search && { search: filters.search })
      });

      const response = await fetch(backendApiUrl+`/admin/users?${params}`);
      if (!response.ok) throw new Error('Failed to fetch users');
      const data: PaginatedResponse = await response.json();
      
      setUsers(data.users);
      setPagination({
        page: data.page,
        limit: data.limit,
        total: data.total,
        pages: data.pages
      });
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await fetch(backendApiUrl+'/admin/users/stats/summary');
      if (!response.ok) throw new Error('Failed to fetch summary');
      const data = await response.json();
      setSummary(data);
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchSummary();
  }, [pagination.page, filters.sortBy, filters.sortOrder, filters.search]);

  const handleSearch = (value: string) => {
    setFilters(prev => ({ ...prev, search: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (field: string) => {
    setFilters(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const toggleSelectUser = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(user => user.user_id));
    }
  };

  const handleExport = () => {
    console.log('Exporting selected users:', selectedUsers);
  };

  const handleBulkEmail = () => {
    console.log('Sending email to selected users:', selectedUsers);
  };

  const getSortIcon = (field: string) => {
    if (filters.sortBy !== field) return <ArrowUpDown className="ml-1 h-4 w-4" />;
    return filters.sortOrder === 'asc' ? 
      <ChevronUp className="ml-1 h-4 w-4" /> : 
      <ChevronDown className="ml-1 h-4 w-4" />;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Customer Management</h1>
              <p className="text-gray-600 mt-2">Manage your customers, view orders, and track engagement</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => fetchUsers()}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center"
                type="button"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </button>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center" type="button">
                <UserPlus className="h-4 w-4 mr-2" />
                Add User
              </button>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Customers</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.summary.total_users.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <UsersIcon className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                <span className="text-green-600">{summary.summary.new_users_today} new today</span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Active Customers</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.summary.users_with_orders.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <ShoppingBag className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-gray-500">
                  {summary.summary.percentage_with_orders}% have made purchases
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">New This Month</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.summary.new_users_month.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg">
                  <UserPlus className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-gray-500">Monthly growth</div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Top Spender</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${summary.top_spenders[0]?.total_spent.toLocaleString() || '0'}
                  </p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <DollarSign className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm text-gray-500 truncate">
                  {summary.top_spenders[0]?.name || 'No purchases yet'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Spenders */}
        {summary && summary.top_spenders.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Top Spenders</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {summary.top_spenders.map((spender:any, index) => (
                  <div key={spender.user_id} className="text-center p-4 border border-gray-200 rounded-lg">
                    <div className="text-2xl font-bold text-gray-900 mb-2">#{index + 1}</div>
                    <div className="font-medium text-gray-900 truncate">{spender.name}</div>
                    <div className="text-sm text-gray-500 truncate">{spender.email}</div>
                    <div className="mt-2">
                      <div className="text-lg font-bold text-blue-600">${spender.total_spent.toLocaleString()}</div>
                      <div className="text-sm text-gray-500">{spender.orders_count} orders</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Filters and Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search customers by name, email..."
                    value={filters.search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                {selectedUsers.length > 0 && (
                  <>
                    <span className="text-sm text-gray-600">{selectedUsers.length} selected</span>
                    <button
                      onClick={handleBulkEmail}
                      className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center"
                      type="button"
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email
                    </button>
                    <button
                      onClick={handleExport}
                      className="px-4 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 flex items-center"
                      type="button"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </button>
                  </>
                )}
                
                <button className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center" type="button">
                  <Filter className="h-4 w-4 mr-2" />
                  Filters
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="w-12 px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedUsers.length === users.length && users.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('last_name')}
                      className="flex items-center hover:text-gray-700"
                      type="button"
                    >
                      Customer
                      {getSortIcon('last_name')}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('created_at')}
                      className="flex items-center hover:text-gray-700"
                      type="button"
                    >
                      Joined
                      {getSortIcon('created_at')}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('total_orders')}
                      className="flex items-center hover:text-gray-700"
                      type="button"
                    >
                      Orders
                      {getSortIcon('total_orders')}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('total_spent')}
                      className="flex items-center hover:text-gray-700"
                      type="button"
                    >
                      Total Spent
                      {getSortIcon('total_spent')}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Last Order
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center">
                      <div className="flex justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center">
                      <div className="text-gray-500">No customers found</div>
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.user_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(user.user_id)}
                          onChange={() => toggleSelectUser(user.user_id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">
                            {user.first_name} {user.last_name}
                          </div>
                          <div className="text-sm text-gray-500 truncate max-w-xs">{user.email}</div>
                          <div className="flex items-center mt-1">
                            {user.receive_emails ? (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <Mail className="h-3 w-3 mr-1" />
                                Subscribed
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <Mail className="h-3 w-3 mr-1" />
                                Unsubscribed
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {format(new Date(user.created_at), 'MMM d, yyyy')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <ShoppingBag className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="font-semibold">{user.total_orders}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <DollarSign className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="font-bold text-gray-900">
                            ${user.total_spent.toLocaleString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {user.last_order_date ? (
                          <div className="text-sm text-gray-900">
                            {format(new Date(user.last_order_date), 'MMM d, yyyy')}
                          </div>
                        ) : (
                          <div className="text-sm text-gray-500">No orders yet</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {user.total_orders > 0 ? (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                            <XCircle className="h-4 w-4 mr-1" />
                            New
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <a
                            href={`/admin/users/${user.user_id}`}
                            className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center text-sm"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </a>
                          <button className="p-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50" type="button">
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing <span className="font-semibold">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
                  <span className="font-semibold">
                    {Math.min(pagination.page * pagination.limit, pagination.total)}
                  </span>{' '}
                  of <span className="font-semibold">{pagination.total}</span> customers
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                    type="button"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </button>
                  
                  {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                    let pageNum: number;
                    if (pagination.pages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.page <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.page >= pagination.pages - 2) {
                      pageNum = pagination.pages - 4 + i;
                    } else {
                      pageNum = pagination.page - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`px-3 py-1.5 rounded-lg ${
                          pagination.page === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                        type="button"
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                    type="button"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UsersPage;
// src/types/users.ts
export interface User {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  receive_emails: boolean;
  created_at: string;
  total_orders: number;
  total_spent: number;
  last_order_date: string | null;
}

export interface UserStats {
  total_orders: number;
  total_paid_orders: number;
  total_spent: number;
  avg_order_value: number;
  last_order_date: string | null;
  first_order_date: string | null;
  order_status_breakdown: Record<string, number>;
  payment_method_breakdown: Record<string, number>;
}

export interface OrderItemDetail {
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  variation_info?: Record<string, any> | null;
}

export interface RecentOrder {
  order_id: string;
  total: number;
  order_status: string;
  payment_status: string;
  created_at: string;
  items_count: number;
  items: OrderItemDetail[];
}

export interface Review {
  review_id: number;
  product_id: number;
  product_name: string;
  rating: number;
  title: string | null;
  comment: string | null;
  created_at: string;
  admin_reply: string | null;
  replied_at: string | null;
  helpful_votes: number;
  not_helpful_votes: number;
}

export interface UserDetail {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  receive_emails: boolean;
  created_at: string;
  stats: UserStats;
  recent_orders: RecentOrder[];
  reviews: Review[];
}

export interface PaginatedResponse {
  users: User[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface TopSpender {
  user_id: string;
  name: string;
  email: string;
  total_spent: number;
  orders_count: number;
}

export interface MonthlyActivity {
  month: string;
  new_users: number;
  active_users: number;
}

export interface UsersSummary {
  summary: {
    total_users: number;
    users_with_orders: number;
    new_users_today: number;
    new_users_month: number;
    percentage_with_orders: number;
  };
  top_spenders: TopSpender[];
  monthly_activity: MonthlyActivity[];
}

export interface DeleteReviewResponse {
  success: boolean;
  message: string;
  review_id: number;
  deleted_at: string;
}

export interface ReviewStats {
  review: Review;
  statistics: {
    helpful_votes: number;
    not_helpful_votes: number;
    total_votes: number;
    product_avg_rating: number;
    total_product_reviews: number;
  };
  impact: {
    will_affect_product_rating: boolean;
    new_avg_rating: number;
    votes_lost: number;
  };
}

export interface BulkDeleteRequest {
  review_ids: number[];
}

export interface BulkDeleteResponse {
  success: boolean;
  message: string;
  deleted_count: number;
}