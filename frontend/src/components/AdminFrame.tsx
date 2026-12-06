import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface AdminFrameProps {
  children: React.ReactNode;
  selected?: string; // Optional prop for manual selection
}

interface Tab {
  tabName: string;
  path: string;
  icon?: string;
}

const AdminFrame: React.FC<AdminFrameProps> = ({ children, selected }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs: Tab[] = [
    { tabName: "Go to Site", path: "/", icon: "🚀" },
    { tabName: "Dashboard", path: "/admin/dashboard", icon: "📊" },
    // { tabName: "Customisations", path: "/admin/custom", icon: "🎨" },
    { tabName: "Media", path: "/admin/media", icon: "🖼️" },
    { tabName: "Products", path: "/admin/products", icon: "📦" },
    { tabName: "Categories", path: "/admin/categories", icon: "📑" },
    { tabName: "Orders", path: "/admin/orders", icon: "📋" },
    { tabName: "Users", path: "/admin/users", icon: "👥" },
    // { tabName: "Statistics/Analytics", path: "/admin/statistics", icon: "📈" },
    // { tabName: "Marketing", path: "/admin/marketing", icon: "📢" },
    { tabName: "Shipping", path: "/admin/shipping", icon: "🚚" },
    { tabName: "Payment settings", path: "/admin/paymentSettings", icon: "💳" },
    // { tabName: "Members", path: "/admin/members", icon: "👤" },
  ];

  const isTabActive = (path: string) => {
    // Use selected prop if provided, otherwise use current route
    return selected ? path.includes(selected) : location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">Admin Panel</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-semibold text-sm">A</span>
                </div>
                <div className="text-sm">
                  <p className="font-medium text-gray-900">Welcome Admin</p>
                  <p className="text-gray-500">Administrator</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white shadow-sm border-r border-gray-200 flex-shrink-0">
          <nav className="h-full overflow-y-auto">
            <div className="p-4 space-y-1">
              {tabs.map((tab) => {
                const isActive = isTabActive(tab.path);
                return (
                  <button
                    key={tab.path}
                    onClick={() => navigate(tab.path)}
                    className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-transparent'
                    }`}
                  >
                    <span className="mr-3 text-lg">{tab.icon}</span>
                    <span className="flex-1 text-left">{tab.tabName}</span>
                    {isActive && (
                      <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </aside>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-center">
            <div className="text-center">
              <p className="text-sm text-gray-600">
                © {new Date().getFullYear()} WebGDM. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AdminFrame;