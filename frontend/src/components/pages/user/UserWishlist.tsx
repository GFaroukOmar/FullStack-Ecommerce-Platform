// src/components/user/UserWishlist.tsx
import React, { useState, useEffect, useContext } from 'react';
import { UserContext } from '../../../hooks/UserContext';
import { backendApiUrl, transformDBProduct } from '../../../utils';
import { getUserWishlist } from '../../../api';

import { Product } from '../../../types';
import { set } from 'lodash';
import ProductCard from '../../ProductCard';


interface WishlistItem {
  product_id: number;
  product_name: string;
  price: number;
  discount_price?: number;
  main_media_id?: number;
}

const UserWishlist: React.FC = () => {
  const { token, isAuthenticated, removeFromWishlist } = useContext(UserContext);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchWishlist();
    }
  }, [isAuthenticated, token]);

  const fetchWishlist = async () => {
    setIsLoading(true);
    const data = await getUserWishlist()
      const products = data.map(transformDBProduct)
      setWishlist(products);
    
      setIsLoading(false);
    
  };

  const handleRemoveFromWishlist = async (productId: number) => {
    try {
      await removeFromWishlist(productId);
      setWishlist(prev => prev.filter(item => item.productId !== productId));
    } catch (error) {
      console.error('Error removing from wishlist:', error);
    }
  };

  const handleAddToCart = (productId: number) => {
    // Implement add to cart functionality
    console.log('Add to cart:', productId);
  };

  if (!isAuthenticated) {
    return <div className="text-center py-8">Please log in to view your wishlist.</div>;
  }

  if (isLoading) {
    return <div className="text-center py-8">Loading wishlist...</div>;
  }

  if (error) {
    return <div className="text-center py-8 text-red-600">{error}</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">My Wishlist</h1>
      
      {wishlist.length === 0 ? (
        <div className="text-center py-8 bg-white rounded-lg shadow">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          <p className="text-gray-600 mb-4">Your wishlist is empty.</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {wishlist.map((item) => (
            <ProductCard product={{...item,isInWishlist:true}}/>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserWishlist;