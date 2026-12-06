// src/context/UserContext.tsx
import React, { createContext, useState, useEffect, ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import LoginPopup from "../components/LoginPopup";
import {deleteReview as apiDeleteReview,voteReview as apiVoteReview, addToWishlist as apiAddToWishlist ,removeFromWishlist as apiRemoveFromWishlist } from "../api";
import CreateReviewPopup from "../components/CreateReviewPopup";

// Helper: check if token is expired
  const isTokenExpired = (token: string): boolean => {
    try {
      const decoded: DecodedToken = jwtDecode(token);
      const now = Date.now() / 1000; // current time in seconds
      return decoded.exp < now;
    } catch (err) {
      return true; // if decoding fails, treat as expired
    }
  };

// type User = {
//   // id: string;
//   firstname: string;
//   lastname: string;
//   email: string;
// };

type DecodedToken = {
  exp: number; // expiry time in seconds
  sub?: string; // subject (user id) if included
  [key: string]: any; // any other claims
};

type AuthContextType = {
  // user: User | null;
  token: string | null;
  // login: (token: string, user: User) => void;
  // register: (token: string, user: User) => void;
  login: (token: string) => void;
  register: (token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  addToWishlist:(productId:number)=>Promise<void>,
  removeFromWishlist:(productId:number)=>Promise<void>,
  voteReview:(reviewId:number,isHelpful:boolean | null,onFinishVote:Function | undefined)=>Promise<void>,
  deleteReview:(reviewId:number,onFinishVote:Function | undefined)=>Promise<void>,
  createReview:(productId:number)=>Promise<void>
  
};

export const UserContext = createContext<AuthContextType>({
  // user: null,
  token: null,
  login: () => {},
  register: () => {},
  logout: () => {},
  isAuthenticated: false,
  addToWishlist: async (productId:number)=>{},
  removeFromWishlist:async(productId:number)=>{},
  voteReview:async(reviewId:number,isHelpful:boolean|null,onFinishVote:Function | undefined)=>{},
    deleteReview:async (reviewId:number,onFinishVote:Function | undefined)=>{},
    createReview:async (porudctId:number)=>{}
});

export const UserProvider = ({ children }: { children: ReactNode }) => {
    // const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const isAuthenticated = token !== null && !isTokenExpired(token);
    const [openLoginPopup, setOpenLoginPopup] = useState(false);
    const [openCreateReviewPopup, setCreateReviewPopup] = useState(false);
    const [currentReviewingProduct, setCurrentReviewingProduct] = useState<number | null>(null);

  // Load token + user from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("auth_token");
    // const savedUser = localStorage.getItem("auth_user");

    if (savedToken && !isTokenExpired(savedToken)) {
      setToken(savedToken);
      // setUser(JSON.parse(savedUser));
    } else {
      // Clear if expired
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
    }
  }, []);

  const login = (newToken: string) => {
    if (isTokenExpired(newToken)) {
      logout();
      return;
    }
    setToken(newToken);
    
    localStorage.setItem("auth_token", newToken);
    
  };

  const register = (newToken: string) => {
    login(newToken);
  };

  const logout = () => {
    setToken(null);
  
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
  };
  const addToWishlist = async (productId: number) => {
    if(!isAuthenticated){
        setOpenLoginPopup(true)
        return
    }
    try{
      await apiAddToWishlist(productId)
    }
    catch (e) {
      alert("something went wrong")
    }

    
  }
  
  const voteReview = async (reviewId:number,isHelpful:boolean | null,onFinishVote:Function | undefined )=>{
    if(!isAuthenticated){
      setOpenLoginPopup(true)
      return
    }
    await apiVoteReview(reviewId,isHelpful)
    onFinishVote && onFinishVote()
  
  }
  const deleteReview = async (reviewId:number,onFinishVote:Function | undefined )=>{
    if(!isAuthenticated){
      setOpenLoginPopup(true)
      return
    }
    await apiDeleteReview(reviewId)
    onFinishVote && onFinishVote()
  }

  


  const createReview = async (productId:number)=>{
    if(!isAuthenticated){
      setOpenLoginPopup(true)
      return
    }
    setCurrentReviewingProduct(productId)
    setCreateReviewPopup(true)    
  }
  

  const removeFromWishlist = async (productId: number) => {
    if(!isAuthenticated){
        setOpenLoginPopup(true)
        return
    }
    try{
      await apiRemoveFromWishlist(productId)
    }
    catch (e) {}
  }
  

  const value: AuthContextType = {
    
    token,
    login,
    register,
    logout,
    isAuthenticated,
    addToWishlist,
    removeFromWishlist,
    voteReview,
    deleteReview,
    createReview
  };

  return <UserContext.Provider value={value}>
    {children}
    <LoginPopup isOpen={openLoginPopup} onClose={()=>{setOpenLoginPopup(false)}}></LoginPopup>
    
    <CreateReviewPopup 
      productId={currentReviewingProduct} isOpen={openCreateReviewPopup} onClose={()=>{setCreateReviewPopup(false)}}></CreateReviewPopup>
    </UserContext.Provider>;
};
