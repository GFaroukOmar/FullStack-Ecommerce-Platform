// src/pages/admin/UserDetailPage.tsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Calendar,
  ShoppingBag,
  DollarSign,
  Package,
  Star,
  MessageSquare,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  Truck,
  RotateCcw,
  XCircle,
  CreditCard,
  Download,
  Printer,
  Mail as MailIcon,
  Bell,
  User,
  Filter,
  CheckSquare,
  Square,
  Loader2,
  AlertTriangle
} from 'lucide-react';

import { format } from 'date-fns';
import { BulkDeleteResponse, DeleteReviewResponse, Review, ReviewStats, UserDetail } from './Users';
import ReviewBulkActions from './ReviewBulkActions';
import ReviewDeleteModal from './ReviewDeleteModal';
import { backendApiUrl } from '../../../../utils';

const UserDetailPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [selectedReviews, setSelectedReviews] = useState<number[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isStatsLoading, setIsStatsLoading] = useState<boolean>(false);
  const [bulkDeleting, setBulkDeleting] = useState<boolean>(false);
  const [reviewFilters, setReviewFilters] = useState({
    minRating: 0,
    maxRating: 5,
    hasReply: 'all' as 'all' | 'replied' | 'not_replied'
  });
  const [filteredReviews, setFilteredReviews] = useState<Review[]>([]);
  const [showReplyForm, setShowReplyForm] = useState<number | null>(null);
  const [replyText, setReplyText] = useState<string>('');

  const fetchUserDetail = async () => {
    try {
      setLoading(true);
      const response = await fetch(backendApiUrl+`/admin/users/${userId}`);
      if (!response.ok) throw new Error('Failed to fetch user details');
      const data = await response.json();
      setUser(data);
      setFilteredReviews(data.reviews);
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewStats = async (reviewId: number) => {
    try {
      setIsStatsLoading(true);
      const response = await fetch(backendApiUrl+`/admin/users/${userId}/review/${reviewId}/stats`);
      if (!response.ok) throw new Error('Failed to fetch review stats');
      const data = await response.json();
      setReviewStats(data);
    } catch (error) {
      console.error('Error fetching review stats:', error);
    } finally {
      setIsStatsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchUserDetail();
    }
  }, [userId]);

  useEffect(() => {
    if (!user) return;
    
    let filtered = user.reviews;
    
    // Apply rating filters
    if (reviewFilters.minRating > 0) {
      filtered = filtered.filter(review => review.rating >= reviewFilters.minRating);
    }
    if (reviewFilters.maxRating < 5) {
      filtered = filtered.filter(review => review.rating <= reviewFilters.maxRating);
    }
    
    // Apply reply filter
    if (reviewFilters.hasReply === 'replied') {
      filtered = filtered.filter(review => review.admin_reply);
    } else if (reviewFilters.hasReply === 'not_replied') {
      filtered = filtered.filter(review => !review.admin_reply);
    }
    
    setFilteredReviews(filtered);
    setSelectedReviews([]);
  }, [user, reviewFilters]);

  const handleDeleteReview = async () => {
    if (!selectedReview || !userId) return;
    
    try {
      setIsDeleting(true);
      
      const response = await fetch(backendApiUrl+`/admin/users/${userId}/review/${selectedReview.review_id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete review');
      }
      
      const result: DeleteReviewResponse = await response.json();
      
      if (result.success) {
        // Update local state
        if (user) {
          setUser({
            ...user,
            reviews: user.reviews.filter(r => r.review_id !== selectedReview.review_id)
          });
        }
        
        alert(`Review #${selectedReview.review_id} deleted successfully`);
        
        // Close modal
        setShowDeleteModal(false);
        setSelectedReview(null);
        setReviewStats(null);
      }
    } catch (error) {
      console.error('Error deleting review:', error);
      alert('Failed to delete review');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (!userId || selectedReviews.length === 0) return;
    
    try {
      setBulkDeleting(true);
      
      const response = await fetch(backendApiUrl+`/admin/users/${userId}/reviews/bulk`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ review_ids: selectedReviews })
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete reviews');
      }
      
      const result: BulkDeleteResponse = await response.json();
      
      if (result.success) {
        // Update local state
        if (user) {
          setUser({
            ...user,
            reviews: user.reviews.filter(r => !selectedReviews.includes(r.review_id))
          });
        }
        
        alert(`${result.deleted_count} reviews deleted successfully`);
        
        // Clear selection
        setSelectedReviews([]);
      }
    } catch (error) {
      console.error('Error bulk deleting reviews:', error);
      alert('Failed to delete reviews');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleDeleteClick = (review: Review) => {
    setSelectedReview(review);
    fetchReviewStats(review.review_id);
    setShowDeleteModal(true);
  };

  const toggleReviewSelection = (reviewId: number) => {
    setSelectedReviews(prev =>
      prev.includes(reviewId)
        ? prev.filter(id => id !== reviewId)
        : [...prev, reviewId]
    );
  };

  const toggleSelectAllReviews = () => {
    if (selectedReviews.length === filteredReviews.length) {
      setSelectedReviews([]);
    } else {
      setSelectedReviews(filteredReviews.map(r => r.review_id));
    }
  };

  const handleUpdateEmailPreference = async (receiveEmails: boolean) => {
    if (!userId) return;
    
    try {
      const response = await fetch(backendApiUrl+`/admin/users/${userId}/email-preference`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receive_emails: receiveEmails })
      });
      
      if (response.ok) {
        fetchUserDetail();
      }
    } catch (error) {
      console.error('Error updating email preference:', error);
    }
  };

  const handleSubmitReply = async (reviewId: number) => {
    if (!replyText.trim() || !userId) return;
    
    try {
      const response = await fetch(backendApiUrl+`/admin/users/${userId}/review/${reviewId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: replyText })
      });
      
      if (response.ok) {
        setShowReplyForm(null);
        setReplyText('');
        fetchUserDetail();
      }
    } catch (error) {
      console.error('Error submitting reply:', error);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'processing': return <Package className="h-4 w-4" />;
      case 'shipped': return <Truck className="h-4 w-4" />;
      case 'delivered': return <CheckCircle className="h-4 w-4" />;
      case 'returned': return <RotateCcw className="h-4 w-4" />;
      case 'cancelled': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'returned': return 'bg-orange-100 text-orange-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">User not found</h2>
          <button
            onClick={() => navigate('/admin/users')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            type="button"
          >
            Back to Users
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => navigate('/admin/users')}
              className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
              type="button"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Users
            </button>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                  {user.first_name} {user.last_name}
                </h1>
                <div className="flex items-center space-x-4 mt-2">
                  <div className="flex items-center text-gray-600">
                    <Mail className="h-4 w-4 mr-2" />
                    {user.email}
                  </div>
                  <div className="flex items-center text-gray-600">
                    <Calendar className="h-4 w-4 mr-2" />
                    Joined {format(new Date(user.created_at), 'MMMM d, yyyy')}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center" type="button">
                  <MailIcon className="h-4 w-4 mr-2" />
                  Send Email
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center" type="button">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </button>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-500">Total Orders</p>
                  <p className="text-2xl font-bold text-gray-900">{user.stats.total_orders}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <ShoppingBag className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="text-sm text-gray-500">
                {user.stats.total_paid_orders} paid orders
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-500">Total Spent</p>
                  <p className="text-2xl font-bold text-gray-900">${user.stats.total_spent.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <DollarSign className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="text-sm text-gray-500">
                ${user.stats.avg_order_value.toFixed(2)} avg. order
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-500">Account Status</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {user.stats.total_orders > 0 ? 'Active' : 'New'}
                  </p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg">
                  <User className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="flex items-center">
                {user.receive_emails ? (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <Bell className="h-3 w-3 mr-1" />
                    Email subscribed
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    <Bell className="h-3 w-3 mr-1" />
                    Email unsubscribed
                  </span>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray-500">Customer Since</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {format(new Date(user.stats.first_order_date || user.created_at), 'MMM yyyy')}
                  </p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg">
                  <Calendar className="h-6 w-6 text-orange-600" />
                </div>
              </div>
              <div className="text-sm text-gray-500">
                {user.stats.last_order_date ? 
                  `Last order ${format(new Date(user.stats.last_order_date), 'MMM d')}` : 
                  'No orders yet'}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-8">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                {['overview', 'orders', 'reviews', 'wishlist', 'activity'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`
                      py-4 px-1 border-b-2 font-medium text-sm
                      ${activeTab === tab
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }
                    `}
                    type="button"
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            {activeTab === 'overview' && (
              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Order Status Breakdown */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status</h3>
                    <div className="space-y-3">
                      {Object.entries(user.stats.order_status_breakdown).map(([status, count]) => (
                        <div key={status} className="flex items-center justify-between">
                          <div className="flex items-center">
                            {getStatusIcon(status)}
                            <span className="ml-2 capitalize">{status}</span>
                          </div>
                          <span className="font-semibold">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Methods</h3>
                    <div className="space-y-3">
                      {Object.entries(user.stats.payment_method_breakdown).map(([method, count]) => (
                        <div key={method} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <CreditCard className="h-4 w-4 text-gray-400 mr-2" />
                            <span className="uppercase">{method}</span>
                          </div>
                          <span className="font-semibold">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recent Orders */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Orders</h3>
                    <div className="space-y-4">
                      {user.recent_orders.map((order) => (
                        <div key={order.order_id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="font-medium text-gray-900">#{order.order_id}</div>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.order_status)}`}>
                              {order.order_status}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm text-gray-600">
                            <span>{order.items_count} items</span>
                            <span className="font-bold">${order.total.toFixed(2)}</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-2">
                            {format(new Date(order.created_at), 'MMM d, yyyy HH:mm')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Email Preferences */}
                <div className="mt-8 pt-8 border-t border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Preferences</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Marketing Emails</p>
                      <p className="text-sm text-gray-500">
                        Receive promotional emails, discounts, and updates
                      </p>
                    </div>
                    <button
                      onClick={() => handleUpdateEmailPreference(!user.receive_emails)}
                      className={`px-4 py-2 rounded-lg font-medium ${
                        user.receive_emails
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : 'bg-red-100 text-red-800 hover:bg-red-200'
                      }`}
                      type="button"
                    >
                      {user.receive_emails ? 'Subscribed' : 'Unsubscribed'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Customer Reviews</h3>
                    <p className="text-gray-600 mt-1">{filteredReviews.length} reviews</p>
                  </div>
                  
                  {/* Review Filters */}
                  <div className="flex items-center space-x-4 mt-4 md:mt-0">
                    <div className="flex items-center space-x-2">
                      <Filter className="h-4 w-4 text-gray-400" />
                      <select
                        value={reviewFilters.hasReply}
                        onChange={(e) => setReviewFilters(prev => ({
                          ...prev,
                          hasReply: e.target.value as 'all' | 'replied' | 'not_replied'
                        }))}
                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                      >
                        <option value="all">All Reviews</option>
                        <option value="replied">With Admin Reply</option>
                        <option value="not_replied">Without Reply</option>
                      </select>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <select
                        value={reviewFilters.minRating}
                        onChange={(e) => setReviewFilters(prev => ({
                          ...prev,
                          minRating: parseInt(e.target.value)
                        }))}
                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                      >
                        <option value="0">Min Rating</option>
                        {[1, 2, 3, 4, 5].map(rating => (
                          <option key={rating} value={rating}>{rating}+ stars</option>
                        ))}
                      </select>
                      
                      <select
                        value={reviewFilters.maxRating}
                        onChange={(e) => setReviewFilters(prev => ({
                          ...prev,
                          maxRating: parseInt(e.target.value)
                        }))}
                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                      >
                        <option value="5">Max Rating</option>
                        {[1, 2, 3, 4, 5].map(rating => (
                          <option key={rating} value={rating}>{rating} stars max</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                
                {filteredReviews.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No reviews found</p>
                  </div>
                ) : (
                  <>
                    {/* Reviews Table */}
                    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="w-12 px-6 py-3">
                                <input
                                  type="checkbox"
                                  checked={selectedReviews.length === filteredReviews.length && filteredReviews.length > 0}
                                  onChange={toggleSelectAllReviews}
                                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Product
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Rating
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Review
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Date
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Status
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {filteredReviews.map((review) => (
                              <tr key={review.review_id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                  <input
                                    type="checkbox"
                                    checked={selectedReviews.includes(review.review_id)}
                                    onChange={() => toggleReviewSelection(review.review_id)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                </td>
                                <td className="px-6 py-4">
                                  <div className="font-medium text-gray-900">
                                    {review.product_name}
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center">
                                    {renderStars(review.rating)}
                                    <span className="ml-2 text-sm font-medium text-gray-900">
                                      {review.rating}/5
                                    </span>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="max-w-xs">
                                    <div className="font-medium text-gray-900 truncate">
                                      {review.title || 'No title'}
                                    </div>
                                    <div className="text-sm text-gray-500 truncate">
                                      {review.comment || 'No comment'}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="text-sm text-gray-900">
                                    {format(new Date(review.created_at), 'MMM d, yyyy')}
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  {review.admin_reply ? (
                                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Replied
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                      <Clock className="h-3 w-3 mr-1" />
                                      Pending
                                    </span>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center space-x-2">
                                    <button
                                      onClick={() => setShowReplyForm(showReplyForm === review.review_id ? null : review.review_id)}
                                      className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center text-sm"
                                      type="button"
                                    >
                                      <MessageSquare className="h-4 w-4 mr-1" />
                                      {review.admin_reply ? 'Edit Reply' : 'Reply'}
                                    </button>
                                    <button
                                      onClick={() => handleDeleteClick(review)}
                                      className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 flex items-center text-sm"
                                      type="button"
                                    >
                                      <Trash2 className="h-4 w-4 mr-1" />
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Reply Forms */}
                    {filteredReviews.map((review) => (
                      showReplyForm === review.review_id && (
                        <div key={review.review_id} className="mb-6 border border-gray-200 rounded-lg p-6">
                          <h4 className="font-medium text-gray-900 mb-4">
                            {review.admin_reply ? 'Edit Admin Reply' : 'Add Admin Reply'}
                          </h4>
                          <textarea
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Type your reply here..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            rows={3}
                          />
                          <div className="flex justify-end space-x-2 mt-4">
                            <button
                              onClick={() => {
                                setShowReplyForm(null);
                                setReplyText('');
                              }}
                              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                              type="button"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSubmitReply(review.review_id)}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                              type="button"
                            >
                              Submit Reply
                            </button>
                          </div>
                        </div>
                      )
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      <ReviewBulkActions
        selectedCount={selectedReviews.length}
        onBulkDelete={handleBulkDelete}
        onClearSelection={() => setSelectedReviews([])}
        isDeleting={bulkDeleting}
      />

      {/* Delete Modal */}
      <ReviewDeleteModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedReview(null);
          setReviewStats(null);
        }}
        onConfirm={handleDeleteReview}
        review={{
          id: selectedReview?.review_id || 0,
          productName: selectedReview?.product_name || '',
          rating: selectedReview?.rating || 0,
          comment: selectedReview?.comment || null,
          createdAt: selectedReview?.created_at || ''
        }}
        stats={reviewStats}
        isLoading={isDeleting}
        isStatsLoading={isStatsLoading}
      />
    </>
  );
};

export default UserDetailPage;