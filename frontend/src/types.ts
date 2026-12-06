type AttributeValue = {
    valueId: number;
    value: string;
    colorCode?: string;
    mediaId?:number
};
export const ATTRIBUTE_TYPES = ["label", "color", "pattern"] as const;
type AttributeType = typeof ATTRIBUTE_TYPES[number];
type Attribute = {
    attributeId: number;
    attributeName: string;
    attributeType: AttributeType;
    values: AttributeValue[];
};
interface VariationCreate{
    variationId:number, // for frontend operations only
    stockQuantity:number,
    mediaId?:number,
    attributes: {
        attributeName: string;
        value:string
        valueId:number,
        attributeId:number
    }[];
}
interface Badge {
    badgeId:number;
    badgeName:string
    textColor:string
    backgroundColor:string
}

// One attribute-value pair inside a combination
export interface MediaGroupCombinationAttributeCreate {
  
  attributeId: number;
  attributeName: string;
  valueId: number;
  value: string;
}

// A combination of attributes mapped to one or more media items
export interface MediaGroupCombinationCreate {
  attributes: MediaGroupCombinationAttributeCreate[];
  id:number // for frontend operations only
  attributeValues: string[]; // just values, e.g. ["red", "adidas"]
  mediaIds: number[];        // no nulls, always []
}

export interface MediaGroupCreate {
  attributeNames: string[];                 // e.g. ["color", "logo"]
  separatePages: boolean;                   // default false
  combinations: MediaGroupCombinationCreate[];
}
interface ProductCreate{

    productId:number,
    productName:string,
    stockQuantity:number,
    maxSellingQuantity?:number,
    price:number,
    discountPrice?:number,
    discountEndTime?:string,
    media?:{mediaId:number,isMainMedia:boolean}[],
    categoryIds?:number[],
    shortDescription?:string,
    description?:string,
    attributes?: Attribute[];
    tags?:string[]
    badges?:Badge[]
    mediaGroup:MediaGroupCreate
    variations?:VariationCreate[]
}
// all about the product

 interface VariationAttribute {
  variationId: number;
  attributeId: number;
  variationAttributeId: number;
  valueId: number;
  attributeName:string,
  value:string
}
interface Variation {
  stockQuantity: number;
  productId: number;
  variationId: number;
  attributes: VariationAttribute[];
  media: MediaItem[];
}
interface MediaItem {
  url: string;
  altText: string | null;
  mediaId: number;
  createdAt: string; // ISO date string
}
 interface ProductAttributeValue {
  value: string;
  attributeId: number;
  mediaId: number | null;
  valueId: number;
  color_code: string | null;
  media: MediaItem | null;
}

interface ProductAttribute {
  attributeName: string;
  productId: number;
  attributeId: number;
  attributeType: "label" | "color" | "pattern";
  values: ProductAttributeValue[];
}
interface Product{
    productId:number,
    isInWishlist:boolean,
    productName:string,
    categoryIds?:number[],
    tags?:string[]
    price:number,
    stockQuantity:number,
    maxSellingQuantity?:number,
    discountPrice?:number,
    discountEndTime?:string
    shortDescription?:string,
    description?:string,
    mainMediaId:number | null,
    media: MediaItem[];
    badges?:{badgeId:number,badgeName:string,textColor:string,backgroundColor:string}[]
    attributes: ProductAttribute[];
    mediaGroups:{
      attributes:ProductAttribute[]
      seperatePages?:boolean,
      combinations:{
        combinationId:number,
        values:ProductAttributeValue[]
        media:MediaItem[]
      }[]
    }[]
    
    variations: Variation[];

}

interface Media {
  media_id: number;
  url: string;
  alt_text?: string;
  created_at: string;
}

interface Category {
    category_id: number;
    category_name: string;
    parent_id: number | null;
    subcategories: Category[];
    media_id:number | null;
}

interface SelectOption {
    value: number;
    label: string;
}

interface AdminDBProduct {
    product_id: number;
    product_name: string;
    created_at: string | null;
    discount_price?: number;
    stock_quantity: number;
    main_media_id?: number | null;
    price: number;
    discount_end_time?: string;
    max_selling_quantity?: number;
    description?:string
    short_description?:string
    attributes: {
        attribute_name: string;
        product_id: number;
        attribute_id: number;
        attribute_type: "label" | "color" | "pattern";
        values: {
            attribute_id: number;
            value: string;
            media_id?: number | null;
            value_id: number;
            color_code?: string | null;
        }[];
    }[];
    categories: {
        category_id: number;
        parent_id?: number | null;
        media_id?: number | null;
        category_name: string;
    }[];
    variations: {
        variation_id?: number;
        stock_quantity: number;
        media_items:{url:string,alt_text:string | null, created_at:string,media_id:number}[]
        attributes: {        
            attribute_id:number,
            value_id:number
            
        }[];
    }[];
    badges: {
        background_color: string;
        badge_id: number;
        product_id: number;
        badge_name: string;
        text_color: string;
    }[];
    media_items: {
        url: string;
        alt_text?: string | null;
        media_id: number;
        created_at: string;
    }[];
    media_groups: {
      group_id:number,
      product_id:number,
      seperate_pages:boolean,
      attributes:{
        attribute_id:number,
        product_id:number,
        attribute_type:string,
        attribute_name:string,
        media_group_id:number,
        values:{
          value_id:number,
          value:string,
          media_id:number | null,
          color_code:string | null,
          attribute_id:number,
        }[]
        
      }[],
      combinations:{
        combination_id:number,
        group_id:number,
        values:{
          value_id:number,
          value:string,
          media_id:number | null,
          color_code:string | null,
          attribute_id:number,
        }[]
        media_items:{
          media_id:number,
          url:string,
          alt_text:string | null,
          created_at:string
      }[];      
      }[]
    }[]
    tags: {
        tag_name: string;
        tag_id: number;
    }[];
}

interface ShippingMethodCreate{
  name: string,
  type: string,
  basePrice: number,
  estimatedDays: string,
  enabled: boolean
}
interface ShippingRuleCreate{
  areaLevel: string;
  countryIds: number[];
  statesIds: number[];
  price: number;
  enabled: boolean;
  shippingMethodName: string;
}
interface ShippingRuleUpdate{
  areaLevel: string;
  countryIds: number[];
  statesIds: number[];
  price: number;
  enabled: boolean;
  
}

interface RegionCountries {
  id:number,
  name:string
  countries: Country[]
}
interface Country{
  id:number,
  name:string,
  iso2?:string
  states:State[]
}
interface State{
  id:number,
  name:string,
  cities:City[]
  iso2?:string
}
interface City {
    id: number;
    name: string;
}


interface ProductCardProps{
    productId:number,
    variationId?:number
    attributes?:{attributeName:string,value:string}[]
    productName:string,
    productCardImage:string,
    price:number,
    categories:string[],
    discountPrice?:number,
    shortDescription?:string,
    badges:Badge[],
    overlayColor?:string,
    stockQuantity:number,
    isInWishlist:boolean
}

interface CartProduct {
    productId: number;
    variationId?: number | null;
    productName: string;
    cartQuantity: number;
    price: number;
    discountPrice?: number;
    discountEndTime?: Date;
    stockQuantity: number;
    maxSellingQuantity?: number;
    thumbnailImage:string,
    attributes?: {attributeName:string,value:string}[];
    // sku: string;
}


interface PaymentRequest {
  contactInformation: {
    firstName: string;   // 1-50 chars
    lastName: string;    // 1-50 chars
    email: string;       // up to 255 chars
    phoneNumber: string; // E.164, up to 20 chars
  };

  shipping: {
    addressLine1: string;   // required
    addressLine2?: string;  // optional
    zipCode: string;        // 3-20 chars
    countryId: number;
    stateId?: number;
    // cityId?: number;
    city?: string;
    shippingCarrier:string;
    signature?:string
    shippingRuleId?: number;
  };

  orderedMarchendise: {
    productId: number;
    variationId?: number | null; // optional
    quantity: number;
  }[];
}


export type PaymentMethod = 'stripe' | 'cod' | 'paypal'
export type OrderStatus = "pending" | "shipped" | "delivered" | "returned" |"cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface OrderListItem {
  order_id: string
  created_at: string
  first_name: string
  last_name: string
  email: string
  total: number
  order_status: OrderStatus
  payment_status: PaymentStatus
}

export interface OrderItem {
  order_item_id: number
  product_id?: number | null
  variation_id?: number | null
  quantity: number
  unit_price: number
  total_price: number
  
}

export type OrderDetailItem = {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  media_url: string;
  variation?: {
    media_url?: string;
    attributes: {
      type: "label" | "color" | "pattern";
      attribute: string;
      value: string;
      color_code?: string;
      media_url?: string;
    }[];
  };
};
export interface OrderDetail {
  order_id: string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;  
  created_at: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  country: string;
  state: string;
  city: string;
  zip_code: string;
  address_line_1: string;
  address_line_2: string;
  total: number;  
  payment_method: "paypal" | "cod" | "stripe";
  transaction_id: string;

  items: OrderDetailItem[];
  shipping: {
    customer_shipping_carrier: string  
    customer_shipping_service_name: string 
    customer_shipping_service_type: string 
    customer_shipping_service_estimated_days: string 
    customer_shipping_cost: number 

    admin_shipping_carrier: string 
    admin_shipping_service_name: string
    admin_shipping_service_type: string
    admin_shipping_service_estimated_days: string 
    admin_shipping_cost: number 

    shipping_label_url: string 
    shipping_cost_difference: number 
    tracking_numbers: any[] 
    packages: {
      length: number;
      width: number;
      height: number;
      weight: number;
      weight_unit: string;
      dimensions_units: string;    
    }[] | null;
  };
};


interface PublicDBProductReview{
  review_id:number,
  
  author:string,
  rating:number
  is_helpful:boolean | null 
  comment:string | null,
  title:string|null,
  is_helpful_counter:number,
  is_not_helpful_counter:number,
}

interface PublicDatabaseProduct extends AdminDBProduct {
  reviews:PublicDBProductReview[],
  is_in_wishlist: boolean;
}

interface FedexSettings {
  enabled: boolean
  display_rates: boolean
  pricing_mode: "DROPOFF_AT_FEDEX_LOCATION" | "USE_SCHEDULED_PICKUP"
  rate_type : "ACCOUNT"|"LIST"|"RETAIL"|"PREFERRED"|"PAYOR_ACCOUNT"|"PAYOR_LIST"|"PAYOR_RETAIL"|"ONE_RATE"
  default_packaging: {
    dimensions_units:string
    weight_unit:string
    weight: number
    height: number
    length: number
    width: number
  }
  shipper_address: {
    name: string
    company?: string
    phone: string
    country: string
    state: string
    city: string
    zip: string
    street1: string
    street2?: string
  }
  credentials: {
    account_number: string
    api_key: string
    api_secret: string
    api_url: string
  }
  allowed_services: string[]
}


interface CheckoutShippingService {
  carrier:string
  service_id:number|string
  service_name: string;
  service_type:string
  price: number;  
  currency:string
  estimated_days?:String ;
  signature?:string
  
}

export interface PaypalSettings {
  api_base_url: string;
  client_id: string;
  secret: string;
  webhook_id: string | null;
}

export interface PaypalSettingsResponse {
  payment_method: string;
  settings: PaypalSettings;
  updated_at: string;
  payment_method_id: number;
  created_at: string;
}

export interface StripeSettings {
  api_key: string;
  webhook_secret: string;
  public_key:string
}

export interface CreateWebhookRequest {
  domain: string;
}

export interface CreateWebhookResponse {
  message: string;
  webhook_id: string;
}

export interface WebhooksResponse {
  webhooks: PaypalWebhook[];
}

export interface PaypalWebhookEventType {
  name: string;
  description: string;
  status: string;
}

export interface PaypalWebhookLink {
  href: string;
  rel: string;
  method: string;
}

export interface PaypalWebhook {
  id: string;
  url: string;
  event_types: PaypalWebhookEventType[];
  links: PaypalWebhookLink[];
}



export enum FedExServiceType {
  FEDEX_INTERNATIONAL_PRIORITY_EXPRESS = "FEDEX_INTERNATIONAL_PRIORITY_EXPRESS",
  INTERNATIONAL_FIRST = "INTERNATIONAL_FIRST",
  FEDEX_INTERNATIONAL_PRIORITY = "FEDEX_INTERNATIONAL_PRIORITY",
  FEDEX_FREIGHT_PRIORITY = "FEDEX_FREIGHT_PRIORITY",
  FEDEX_FREIGHT_ECONOMY = "FEDEX_FREIGHT_ECONOMY",
  INTERNATIONAL_ECONOMY = "INTERNATIONAL_ECONOMY",
  FEDEX_GROUND = "FEDEX_GROUND",
  FIRST_OVERNIGHT = "FIRST_OVERNIGHT",
  FEDEX_FIRST_FREIGHT = "FEDEX_FIRST_FREIGHT",
  FEDEX_1_DAY_FREIGHT = "FEDEX_1_DAY_FREIGHT",
  FEDEX_2_DAY_FREIGHT = "FEDEX_2_DAY_FREIGHT",
  FEDEX_3_DAY_FREIGHT = "FEDEX_3_DAY_FREIGHT",
  INTERNATIONAL_PRIORITY_FREIGHT = "INTERNATIONAL_PRIORITY_FREIGHT",
  INTERNATIONAL_ECONOMY_FREIGHT = "INTERNATIONAL_ECONOMY_FREIGHT",
  FEDEX_INTERNATIONAL_CONNECT_PLUS = "FEDEX_INTERNATIONAL_CONNECT_PLUS",
  FEDEX_INTERNATIONAL_DEFERRED_FREIGHT = "FEDEX_INTERNATIONAL_DEFERRED_FREIGHT",
  INTERNATIONAL_PRIORITY_DISTRIBUTION = "INTERNATIONAL_PRIORITY_DISTRIBUTION",
  INTERNATIONAL_DISTRIBUTION_FREIGHT = "INTERNATIONAL_DISTRIBUTION_FREIGHT",
  INTL_GROUND_DISTRIBUTION = "INTL_GROUND_DISTRIBUTION",
  GROUND_HOME_DELIVERY = "GROUND_HOME_DELIVERY",
  SMART_POST = "SMART_POST",
  PRIORITY_OVERNIGHT = "PRIORITY_OVERNIGHT",
  STANDARD_OVERNIGHT = "STANDARD_OVERNIGHT",
  FEDEX_2_DAY = "FEDEX_2_DAY",
  FEDEX_2_DAY_AM = "FEDEX_2_DAY_AM",
  FEDEX_EXPRESS_SAVER = "FEDEX_EXPRESS_SAVER",
  SAME_DAY = "SAME_DAY",
  SAME_DAY_CITY = "SAME_DAY_CITY",
  TRANSBORDER_DISTRIBUTION = "TRANSBORDER_DISTRIBUTION",
  FEDEX_FIRST = "FEDEX_FIRST",
  FEDEX_ECONOMY = "FEDEX_ECONOMY",
  FEDEX_PRIORITY = "FEDEX_PRIORITY",
  FEDEX_PRIORITY_EXPRESS = "FEDEX_PRIORITY_EXPRESS",
  FEDEX_PRIORITY_EXPRESS_FREIGHT = "FEDEX_PRIORITY_EXPRESS_FREIGHT",
  FEDEX_PRIORITY_FREIGHT = "FEDEX_PRIORITY_FREIGHT",
  FEDEX_ECONOMY_FREIGHT = "FEDEX_ECONOMY_FREIGHT",
  FEDEX_REGIONAL_ECONOMY = "FEDEX_REGIONAL_ECONOMY",
  FEDEX_REGIONAL_ECONOMY_FREIGHT = "FEDEX_REGIONAL_ECONOMY_FREIGHT",
  FEDEX_ECONOMY_SELECT = "FEDEX_ECONOMY_SELECT"}
export type {CheckoutShippingService,FedexSettings,PublicDBProductReview,PublicDatabaseProduct,PaymentRequest,CartProduct,Badge,ProductCardProps ,ProductAttribute,ProductAttributeValue,Variation,VariationAttribute,MediaItem,Country,State,City,RegionCountries,ShippingRuleUpdate,ShippingRuleCreate,Media,AdminDBProduct as DBProduct,AttributeType,AttributeValue,Attribute,VariationCreate,ProductCreate,Product,Category,SelectOption,ShippingMethodCreate};