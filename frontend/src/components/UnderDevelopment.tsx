// src/pages/UnderDevelopment.tsx
import React from 'react';

const UnderDevelopment: React.FC = () => {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="text-center text-white">
        <div className="text-6xl mb-6">🚧</div>
        <h1 className="text-4xl font-bold mb-4">Under Development</h1>
        <h2 className="text-xl font-semibold mb-6">We're working on something amazing!</h2>
        <p className="text-gray-400 max-w-md">
          This page is currently under construction. Please check back later for updates.
        </p>
      </div>
    </div>
  );
};

export default UnderDevelopment;