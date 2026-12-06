// src/api/index.ts
import axios from "axios";
import {State,ProductCreate,Category, DBProduct,Media, ShippingMethodCreate,ShippingRuleCreate,ShippingRuleUpdate, Country, City, PaymentRequest, PublicDatabaseProduct, PublicDBProductReview, FedexSettings, CheckoutShippingService, OrderDetail, PaymentStatus, OrderStatus, PaypalSettingsResponse, PaypalSettings, CreateWebhookRequest, CreateWebhookResponse, WebhooksResponse, StripeSettings} from './types'
import {backendApiUrl, currency} from "./utils"
import { RegionCountries } from "./components/pages/admin-create-update-product/ShippingPage";
import qs from "qs";
import { BaseRenderHookOptions } from "@testing-library/react";




export interface MediaCreateResponse extends Media {}
export interface MediaListResponse extends Media {}
export interface MediaUpdateResponse extends Media {}
export interface MediaDeleteResponse {
  status: string;
}
// ---------- Axios Instance ----------
const api = axios.create({
  baseURL: backendApiUrl,
});

// ---------- API Functions ----------
export const uploadMedia = async (file: File, altText?: string): Promise<MediaCreateResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  if (altText) formData.append("alt_text", altText);

  const res = await api.post<MediaCreateResponse>("/media/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const getAllMedia = async (): Promise<MediaListResponse[]> => {
  const res = await api.get<MediaListResponse[]>("/media/");
  return res.data;
};

export const updateAltText = async (id: number, altText: string): Promise<MediaUpdateResponse> => {
  const formData = new FormData();
  formData.append("alt_text", altText);
  const res = await api.put<MediaUpdateResponse>(`/media/${id}`, formData);
  return res.data;
};

export const deleteMedia = async (id: number): Promise<MediaDeleteResponse> => {
  const res = await api.delete<MediaDeleteResponse>(`/media/${id}`);
  return res.data;
};
export const getCategories = async (): Promise<Category[]> => {
    const res = await api.get<Category[]>('/categories');
    return res.data;
}
export const createProduct= async (product: ProductCreate): Promise<any> => {
    const res = await api.post('/products', product);
    return res.data;
}
export const updateProduct= async (product: ProductCreate,productId:number|string): Promise<any> => {
    const res = await api.put('/products/'+productId, product);
    return res.data;
}
export const getProductById = async (productId: number): Promise<DBProduct> => {
    const res = await api.get(`/products/${productId}`);
    return res.data;
}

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

export const getAllProducts= async (search:string,page:number,limit:number): Promise<ProductsResponse> => {
  console.log("Fetching products with params:", { search, page, limit });
    const res = await api.get(`/products/`,{
      params:{
        search,
        page,
        limit
    }});
    return res.data;
}

export const delteProduct = async (id: number): Promise<MediaDeleteResponse> => {
  const res = await api.delete<MediaDeleteResponse>(`/products/${id}`);
  return res.data;
};

export const createCategory = async (category:{categoryName:string,mediaId?:number | null,parentId?:number})=>{
   const res= await api.post("/categories", category);
   return res.data
}

export const getAllCategories= async (): Promise<Category[]> => {
    const res = await api.get(`/categories/`);
    return res.data;
}


export const deleteCategory = async (id: number) => {
  const res = await api.delete(`/categories/${id}`);
  return res.data;
};

export const createShippingMethod = async (shippingMethod:ShippingMethodCreate)=>{
  const res = await api.post("/admin/shipping/methods",shippingMethod)
  return res.data
}
export const updateShippingMethod = async (id:number|string,shippingMethod:ShippingMethodCreate)=>{
  const res = await api.put(`/admin/shipping/methods/${id}`,shippingMethod)
  return res.data
}

export const getShippingMethods = async () :Promise<[]>=>{
  const res = await api.get(`/admin/shipping/methods/`)
  return res.data
}

export const createShippingRule = async (shippingRule:ShippingRuleCreate)=>{
  const res = await api.post("/admin/shipping/rules",shippingRule)
  return res.data
}

export const updateShippingRule = async (id:number|string,shippingRule:ShippingRuleUpdate)=>{
  const res = await api.put(`/admin/shipping/rules/${id}`,shippingRule)
  return res.data
}
export const deleteShippingRule = async (id:number|string)=>{
  const res = await api.delete(`/admin/shipping/rules/${id}`)
  return res.data
}
export const deleteShippingMethod = async (id:number|string)=>{
  const res = await api.delete(`/admin/shipping/methods/${id}`)
  return res.data
}

// export const getRegions = async ():Promise<RegionNode[]>=>{
//   const res = await api.get(`/admin/geo/regions`)
//   return res.data
// }
// export const getStates = async ():Promise<Record<number, StateItem[]>>=>{
  //   const res = await api.get(`/admin/geo/states`)
  //   return res.data
export const getHiarechy = async ():Promise<RegionCountries[]>=>{
  const res = await api.get(`/admin/geo/geoHiarechy`)
  return res.data
}

export const getStatesByCountry = async (countryId:number|string):Promise<State[]>=>{
  const res = await api.get(`/admin/geo/countries/${countryId}/states`)
  return res.data
}
interface DBShippingRule {
  country_ids?: number[];
  rule_id: number;
  price: number;
  method_id: number;
  area_level: "country" | "state";
  state_ids: number[];
  enabled: boolean;
  shipping_method_name: string;
  estimated_days:string,
  type:string
}
export const getShippingRules = async ():Promise<DBShippingRule[]>=>{
  const res = await api.get(`/admin/shipping/rules`)
  return res.data
}
export const getShippingRulesByCountryAndState = async (countyId:number,stateId:number):Promise<DBShippingRule[]>=>{
    const res = await api.get(`/admin/shipping/rules`,{
      params:{
        country_id:countyId,
        state_id:stateId
      }
    })
    return res.data
}
export const getCheckoutShippingServices = async (countryId:number,stateId:number,zipCode:string):Promise<CheckoutShippingService[]>=>{
    const res = await api.post(`/admin/shipping/rules/checkout`,{
        zipCode,
        countryId,
        stateId
      
    })
    return res.data
}
// user end api calls
export const getEnabledShippingMethods=async () :Promise<[]>=>{
  const res = await api.get(`/admin/shipping/methods/enabled`)
  return res.data
}
export const getCountries= async ():Promise<Country[]> =>{
   const res = await api.get(`/admin/geo/countries`)
    return res.data
}
export const getCities= async (countryId:number,stateId:number):Promise<City[]> =>{
   const res = await api.get(`/admin/geo/country/${countryId}/states/${stateId}/cities`)
    return res.data
}

export const publicGetProductById= async (productId:number):Promise<PublicDatabaseProduct> =>{

  const res = await api.get(`/public/products/${productId}`,{
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
  })
  return res.data
}
export const publicGetProducts= async ():Promise<PublicDatabaseProduct[]> =>{
   const res = await api.get(`/public/products/`,{
     headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
   })
    return res.data
}

interface GetProductsParams {
  min_price?: number;
  max_price?: number;
  category_ids?: number[];
}

export const publicGetFiltredProducts = async (
  params: GetProductsParams = {}
): Promise<PublicDatabaseProduct[]> => {
  let queryString = "";

  if (params.min_price !== undefined) {
    queryString += `min_price=${params.min_price}&`;
  }
  if (params.max_price !== undefined) {
    queryString += `max_price=${params.max_price}&`;
  }
  if (params.category_ids && params.category_ids.length > 0) {
    for (const id of params.category_ids) {
      queryString += `category_ids=${id}&`;
    }
  }

  // remove trailing "&"
  queryString = queryString.replace(/&$/, "");

  const res = await api.get(`/public/products-filter?${queryString}`,{
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
  });
  return res.data;
};

export const publicSearchProducts = async (query: string): Promise<PublicDatabaseProduct[]> => {
  const res = await api.get("/public/search", {
    params: { q: query },
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
  });
  return res.data;
};

export const getClientSecretKey = async (checkoutRequest: PaymentRequest): Promise<any> => {
  const res = await api.post("/payment/stripe/create-payment-intent", checkoutRequest,{
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
  });
  return res.data;
};

export const paypalCreateOrder = async (checkoutRequest: PaymentRequest): Promise<any> => {
  const res = await api.post("/payment/paypal/create-order", checkoutRequest,{
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
  });
  return res.data;
};
export const getOrderById = async (orderId:string): Promise<OrderDetail> => {
  const res = await api.get(`/orders/${orderId}`);
  return res.data;
};

export const updateOrderStatus = async (
  orderId: string, 
  updates: { payment_status?: PaymentStatus; order_status?: OrderStatus }
): Promise<OrderDetail> => {
  const body: any = {};
  if (updates.payment_status !== undefined) body.payment_status = updates.payment_status;
  if (updates.order_status !== undefined) body.order_status = updates.order_status;

  const res = await api.patch(`/orders/${orderId}`, body);
  return res.data;
};

interface TokenRequestResponse {
  access_token: string;
  token_type:string
}
export const requestToken = async (email:string,password:string): Promise<TokenRequestResponse> => {
  const res = await api.post("/auth/token", { email, password });
  return res.data;
};

export const requestOtp = async (email:string): Promise<any> => {
  const res = await api.post("/users/request-otp", {email});
  return res.data;
};

interface UserCreateRequuest {
  first_name: string,
  last_name: string,
  email: string,
  receive_emails: boolean,
  password: string,
  otp: string
}

export const createNewUser = async (user:UserCreateRequuest): Promise<any> => {
  const res = await api.post("/users/",user);
  return res.data;
};

export const addToWishlist = async (productId:number): Promise<any> => {
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.get(`/users/wishlist/${productId}`,{
    headers: { Authorization: `Bearer ${savedToken}` }
  });
  return res.data;
};

export const removeFromWishlist = async (productId:number): Promise<any> => {
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.delete(`/users/wishlist/${productId}`,{
    headers: { Authorization: `Bearer ${savedToken}` }
  });
  return res.data;
};



export const publicGetProductReviews = async (productId:number,offset:number,limit:number): Promise<PublicDBProductReview[]> =>{
  const res = await api.get(`/reviews/product/${productId}`,{
    params:{
      offset,limit
    },
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
      
    }
  })
  return res.data
}

export const voteReview = async (reviewId:number,isHelpful:boolean | null ): Promise<any> =>{
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.post(`/reviews/${reviewId}/vote`,{},{
    headers: { Authorization: `Bearer ${savedToken}` },  
    params:{is_helpful:isHelpful}
  })
  return res.data
}

export const deleteReview = async (reviewId:number): Promise<any> =>{
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.delete(`/reviews/${reviewId}/vote`,{
    headers: { Authorization: `Bearer ${savedToken}` },      
  })
  return res.data
}




export const createUserReview = async (productId:number,reviewTitle:string,comment:string,rating:number): Promise<any> =>{
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.post(`/reviews/user-review`,{
    productId,
    reviewTitle,
    comment,
    rating

  },{
    headers: { Authorization: `Bearer ${savedToken}` },   
  })
  return res.data
}

export const getFedexSettings = async (
  
): Promise<FedexSettings> => {
  const res = await api.get(`/shipping/fedex/settings`)
  return res.data
}

export const updateFedexSettings = async (
  settings: FedexSettings
): Promise<FedexSettings> => {
  const res = await api.put(`/shipping/fedex/settings`, settings)
  return res.data
}


// Types

// PayPal API Functions
export const getPaypalSettings = async (): Promise<PaypalSettingsResponse> => {
  const res = await api.get('/payment/paypal/settings');
  return res.data;
};

export const updatePaypalSettings = async (settings: PaypalSettings): Promise<PaypalSettingsResponse> => {
  const res = await api.put('/payment/paypal/settings', settings);
  return res.data;
};

export const createPaypalWebhook = async (data: CreateWebhookRequest): Promise<CreateWebhookResponse> => {
  const res = await api.post('/payment/paypal/create-webhook', data);
  return res.data;
};

export const getPaypalWebhooks = async (): Promise<WebhooksResponse> => {
  const res = await api.get('/payment/paypal/webhooks');
  return res.data;
};

export const deletePaypalWebhook = async (): Promise<void> => {
  await api.delete(`/payment/paypal/webhooks/`);
};

// Stripe API Functions
export const getStripeSettings = async (): Promise<StripeSettings> => {
  const res = await api.get('/payment/stripe/settings');
  return res.data.settings;
};

export const updateStripeSettings = async (settings: StripeSettings): Promise<StripeSettings> => {
  const res = await api.put('/payment/stripe/settings', settings);
  return res.data;
};
export const getPaymentMethodsStatus = async (): Promise<{
  stripe: boolean;
  paypal: boolean;
  cash_on_delivery: boolean;
}> => {
  const res = await api.get('/payment/payment-methods/status');
  return res.data;
};

export const updatePaymentMethodsStatus = async (status: {
  stripe: boolean;
  paypal: boolean;
  cash_on_delivery: boolean;
}): Promise<{
  stripe: boolean;
  paypal: boolean;
  cash_on_delivery: boolean;
}> => {
  const res = await api.put('/payment/payment-methods/status', status);
  return res.data;
};
export const getPaymentPublicKey = async (paymentMethod:"paypal"|"stripe"): Promise<string> => {
  const res = await api.get('/payment/payment-public-key', {
    params:{
      "payment_method":paymentMethod
    }
  });
  return res.data;
};

export const getUserWishlist = async (): Promise<PublicDatabaseProduct[]> => {
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.get(`/users/me/wishList`,{
    headers: { Authorization: `Bearer ${savedToken}` }
  });
  return res.data;
};

export const getUserData = async (): Promise<any> => {
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.get(`/users/me`,{
    headers: { Authorization: `Bearer ${savedToken}` }
  });
  return res.data;
};

export const getUserOrders = async (skip:number,limit:number,q:string): Promise<any> => {
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.get(`/users/me/orders`,{
    headers: { Authorization: `Bearer ${savedToken}` },
    params:{skip,limit,q}
  });
  return res.data;
};

export const getUserOrderById = async (orderId:string): Promise<any> => {
  const savedToken = localStorage.getItem("auth_token");
  if(!savedToken) throw new Error("User not authenticated");
  const res = await api.get(`/users/me/orders/${orderId}`,{
    headers: { Authorization: `Bearer ${savedToken}` },
  });
  return res.data;
};

export const placeCODOrder = async (checkoutRequest: PaymentRequest): Promise<any> => {
  const res = await api.post("/payment/cod", checkoutRequest,{
    headers:{
      "Authorization": localStorage.getItem("auth_token") ? `Bearer ${localStorage.getItem("auth_token")}` : undefined
    }
  });
  return res.data;
};

