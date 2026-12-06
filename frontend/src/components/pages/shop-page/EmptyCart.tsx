import React from 'react';
import { useNavigate } from 'react-router-dom';
import NavBar from '../../NavBar';
const EmptyCartPage = () => {
    const navigate = useNavigate();
  const handleContinueShopping = () => {
    // Replace with your actual navigation logic
    navigate('/shop');
    // Example: navigate('/products');
  };

  return (
   <>
    
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
      {/* Logo/Header - Minimal */}
      {/* <header className="absolute top-0 left-0 right-0 py-6 px-8"> */}
        {/* <div className="max-w-7xl mx-auto"> */}
          {/* <h1 className="text-2xl font-bold text-black tracking-tight">SHOP</h1> */}
        {/* </div> */}
      {/* </header> */}

      {/* Main Content */}
      <main className="max-w-md w-full text-center">
        {/* Icon/Illustration */}
        <div className="mb-8">
          <div className="w-24 h-24 mx-auto rounded-full border-2 border-gray-200 flex items-center justify-center">
            <svg 
              className="w-12 h-12 text-gray-400" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth="1.5" 
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-black mb-4 tracking-tight">
          Go for shipping
        </h1>

        {/* Subtitle */}
        <p className="text-gray-600 mb-10 text-lg leading-relaxed">
          Your cart is empty. Add items to your cart to proceed with shipping.
        </p>

        {/* Action Button */}
        <button
          onClick={handleContinueShopping}
          className="w-full max-w-xs mx-auto bg-black text-white py-4 px-8 rounded-none font-medium text-base tracking-wide hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-colors duration-200"
        >
          Continue Shopping
        </button>

        {/* Additional Info */}
        <div className="mt-12 pt-8 border-t border-gray-100">
          <p className="text-gray-500 text-sm mb-4">
            Need help with your order?
          </p>
          <a 
            href="/contact" 
            className="text-black font-medium hover:text-gray-700 transition-colors duration-200 text-sm tracking-wide"
          >
            Contact Support →
          </a>
        </div>
      </main>

      {/* Footer */}
      <footer className="absolute bottom-0 left-0 right-0 py-6 px-8 border-t border-gray-100">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center">
          <p className="text-gray-500 text-sm mb-2 sm:mb-0">
            &copy; {new Date().getFullYear()} SHOP. All rights reserved.
          </p>
          <div className="flex space-x-6">
            <a href="/terms" className="text-gray-500 hover:text-black text-sm transition-colors duration-200">
              Terms
            </a>
            <a href="/privacy" className="text-gray-500 hover:text-black text-sm transition-colors duration-200">
              Privacy
            </a>
            <a href="/shipping" className="text-gray-500 hover:text-black text-sm transition-colors duration-200">
              Shipping
            </a>
          </div>
        </div>
      </footer>
    </div>
   </>
  );
};

export default EmptyCartPage;