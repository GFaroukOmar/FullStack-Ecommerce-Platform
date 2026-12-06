import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Edit, Trash2, ChevronLeft, ChevronRight, Filter, X } from 'lucide-react';
import { delteProduct, getAllProducts } from "../../../api";
import { DBProduct } from "../../../types";
import { backendApiUrl, currency } from "../../../utils";

interface ProductsResponse {
  products: DBProduct[];
  pagination: {
    page: number;
    limit: number;
    total_count: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

const ProductsTable = () => {
  const [products, setProducts] = useState<DBProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset to first page when searching
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      
      const response: ProductsResponse = await getAllProducts(
        debouncedSearch,
        page,
        20
      );
      
      setProducts(response.products);
      setTotalPages(response.pagination.total_pages);
      setTotalCount(response.pagination.total_count);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleDelete = async (productId: number) => {
    const confirmation = window.confirm('Are you sure you want to delete this product?')
    if (!confirmation) return;
    
    try {
      await delteProduct(productId);
      setProducts(prev => prev.filter(product => product.product_id !== productId));
      // Refresh to update pagination if needed
      if (products.length === 1 && page > 1) {
        setPage(prev => prev - 1);
      } else {
        fetchProducts();
      }
    } catch (error) {
      console.error('Failed to delete product:', error);
      alert('Failed to delete product');
    }
  };

  const clearSearch = () => {
    setSearch('');
  };

  const goToPage = (newPage: number) => {
    setPage(newPage);
  };

  const renderPagination = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => goToPage(i)}
          className={`px-3 py-1 rounded-lg font-medium transition-colors ${
            page === i
              ? 'bg-blue-500 text-white shadow-md'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
          }`}
        >
          {i}
        </button>
      );
    }

    return (
      <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-gray-200">
        <div className="text-sm text-gray-600">
          Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, totalCount)} of {totalCount} products
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => goToPage(page - 1)}
            disabled={page === 1}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          
          {pages}
          
          <button
            onClick={() => goToPage(page + 1)}
            disabled={page === totalPages}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Products Management</h1>
            <p className="text-gray-600 mt-1">Manage your product catalog efficiently</p>
          </div>
          
          <button
            onClick={() => window.location.href = "/admin/create"}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium shadow-sm"
          >
            <Plus size={20} />
            Create Product
          </button>
        </div>

        {/* Search Bar */}
        <div className="mt-6 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search products by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            />
            {search && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Stock
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Categories
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-gray-500">
                          <Search size={48} className="mb-4 text-gray-300" />
                          <p className="text-lg font-medium mb-2">No products found</p>
                          <p className="text-sm">
                            {debouncedSearch ? 'Try adjusting your search terms' : 'Get started by creating your first product'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    products.map((product) => {
                      const mainImage = product.media_items.find((m) => m.media_id === product.main_media_id) || product.media_items[0];
                      const hasDiscount = product.discount_price && product.discount_price < product.price;
                      const isOutOfStock = product.stock_quantity === 0;

                      return (
                        <tr key={product.product_id} className="hover:bg-gray-50 transition-colors">
                          {/* Product Info */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-shrink-0">
                                {mainImage ? (
                                  <img
                                    src={`${backendApiUrl}/${mainImage.url}`}
                                    alt={mainImage.alt_text || product.product_name}
                                    className="w-12 h-12 rounded-lg object-cover shadow-sm"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center">
                                    <span className="text-xs text-gray-500">No Image</span>
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{product.product_name}</p>
                                <p className="text-sm text-gray-500 truncate max-w-xs">
                                  {product.short_description || 'No description'}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Price */}
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className={`font-semibold ${hasDiscount ? 'text-red-500' : 'text-gray-900'}`}>
                                {currency}{product.price.toLocaleString()}
                              </span>
                              {hasDiscount && (
                                <span className="text-sm text-green-600">
                                  {currency}{product.discount_price?.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Stock */}
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              isOutOfStock 
                                ? 'bg-red-100 text-red-800'
                                : product.stock_quantity < 10
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {isOutOfStock ? 'Out of Stock' : `${product.stock_quantity} in stock`}
                            </span>
                          </td>

                          {/* Categories */}
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {product.categories.slice(0, 2).map((cat) => (
                                <span
                                  key={cat.category_id}
                                  className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800"
                                >
                                  {cat.category_name}
                                </span>
                              ))}
                              {product.categories.length > 2 && (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-600">
                                  +{product.categories.length - 2} more
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Status Badges */}
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {product.badges.map((badge) => (
                                <span
                                  key={badge.badge_id}
                                  className="inline-flex items-center px-2 py-1 rounded text-xs font-medium border"
                                  style={{
                                    backgroundColor: badge.background_color,
                                    color: badge.text_color,
                                    borderColor: badge.background_color
                                  }}
                                >
                                  {badge.badge_name}
                                </span>
                              ))}
                            </div>
                          </td>

                          {/* Created Date */}
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {product.created_at ? new Date(product.created_at).toLocaleDateString() : '-'}
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => window.location.href = `/admin/update/${product.product_id}`}
                                className="flex items-center gap-1 px-3 py-1 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-sm font-medium"
                              >
                                <Edit size={14} />
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(product.product_id)}
                                className="flex items-center gap-1 px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium"
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {products.length > 0 && renderPagination()}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductsTable;