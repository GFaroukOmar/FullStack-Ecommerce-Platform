import React, { useContext, useState } from "react";
import SideCart from "./SideCart";
import SearchBar from "./SearchBar";
import { UserContext } from "../hooks/UserContext";
import { useNavigate } from "react-router-dom";
import UserDropdown from "./UserDropdown";
import { 
  Menu, 
  X, 
  ShoppingCart, 
  Search,
  User
} from "lucide-react"; // Install lucide-react: npm install lucide-react

const pages = [
    { pageName: "home", path: "/" },
    { pageName: "shop", path: "/shop" },
    { pageName: "cart", path: "/cart" },
    { pageName: "checkout", path: "/checkout" },
    { pageName: "demo admin", path: "/admin" },
];
export const Logo=()=>{
    return(
           <div className="flex items-center space-x-2  ">
                                <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg"></div>
                                <span className="text-2xl font-bold">FLEXWEAR</span>
                            </div>
    )
}
const NavBar = ({ currentPage = "home" }) => {
    const user = useContext(UserContext);
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    return (
        <nav className="w-full bg-white shadow-sm">
            <div className="container mx-auto px-4 py-4">
                {/* Desktop Navbar */}
                <div className="hidden md:flex items-center justify-between">
                    {/* Logo */}
                    <div 
                        className="text-2xl font-bold cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => navigate("/")}
                    >
                        <Logo></Logo>
                    </div>

                    {/* Navigation Links */}
                    <div className="flex items-center space-x-8">
                        {pages.map((p) => (
                            <button
                                key={p.pageName}
                                className={`text-sm font-medium transition-colors hover:text-black ${
                                    currentPage === p.pageName
                                        ? "text-black font-semibold"
                                        : "text-gray-500"
                                }`}
                                onClick={() => navigate(p.path)}
                            >
                                {p.pageName}
                            </button>
                        ))}
                    </div>

                    {/* Right Side Actions */}
                    <div className="flex items-center space-x-6">
                        <div className="hidden lg:block">
                            <SearchBar />
                        </div>
                        
                        <div className="hidden md:block">
                            <UserDropdown />
                        </div>
                        
                        <div className="relative">
                            <SideCart />
                        </div>
                    </div>
                </div>

                {/* Mobile Navbar */}
                <div className="md:hidden">
                    <div className="flex items-center justify-between">
                        {/* Logo */}
                        <div 
                            className="text-xl font-bold cursor-pointer"
                            onClick={() => navigate("/")}
                        >
                            <Logo></Logo>
                         
                        </div>

                        {/* Mobile Icons */}
                        <div className="flex items-center space-x-4">
                            {/* Search Icon */}
                            <button 
                                onClick={() => setIsSearchOpen(!isSearchOpen)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <Search size={20} />
                            </button>

                            {/* User Dropdown */}
                            <div className="md:hidden">
                                <UserDropdown />
                            </div>

                            {/* Cart Icon */}
                            <div className="relative">
                                <SideCart />
                            </div>

                            {/* Mobile Menu Toggle */}
                            <button
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Search Bar */}
                    {isSearchOpen && (
                        <div className="mt-4">
                            <SearchBar />
                        </div>
                    )}

                    {/* Mobile Menu */}
                    {isMenuOpen && (
                        <div className="mt-6 space-y-4 pb-4">
                            {pages.map((p) => (
                                <button
                                    key={p.pageName}
                                    className={`block w-full text-left py-2 px-4 rounded-lg transition-colors ${
                                        currentPage === p.pageName
                                            ? "bg-black text-white font-semibold"
                                            : "text-gray-700 hover:bg-gray-100"
                                    }`}
                                    onClick={() => {
                                        navigate(p.path);
                                        setIsMenuOpen(false);
                                    }}
                                >
                                    {p.pageName}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default NavBar;