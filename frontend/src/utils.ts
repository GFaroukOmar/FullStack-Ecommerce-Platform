import { type } from 'node:os';
import {ProductCreate,Product,Category, DBProduct, ProductAttributeValue} from './types'
import { MediaItem,ProductAttribute,Variation,PublicDatabaseProduct} from './types';
import { ProductCartProps } from './components/product-card';


const backendApiUrl="http://localhost:8000/api/v1"
// const backendApiUrl="http://localhost:8000"
// const backendApiUrl="https://ecommerce-project-j3it.onrender.com"
const currency='£'

function generateRandomId() {
    return Math.floor(Math.random() * (10000 + 1));
}



function mapDbProductToProductCreate(dbProduct: DBProduct): ProductCreate {
    return {
        productId: dbProduct.product_id,
        productName: dbProduct.product_name,
        stockQuantity: dbProduct.stock_quantity,
        maxSellingQuantity: dbProduct.max_selling_quantity,
        price: dbProduct.price,
        discountPrice: dbProduct.discount_price,
        discountEndTime: dbProduct.discount_end_time,
        description: dbProduct.description,
        shortDescription: dbProduct.short_description,
        media: dbProduct.media_items?.map((m: any) => ({
            mediaId: m.media_id,
            isMainMedia: m.media_id === dbProduct.main_media_id
        })),
        categoryIds: dbProduct.categories?.map((c: any) => c.category_id),
        attributes: dbProduct.attributes?.map((a: any) => ({
            attributeId: a.attribute_id,
            attributeName: a.attribute_name,
            attributeType: a.attribute_type,
            values: a.values.map((v: any) => ({
                valueId: v.value_id,
                value: v.value,
                colorCode: v.color_code || undefined,
                mediaId: v.media_id || undefined
            }))
        })),
        tags: dbProduct.tags?.map((t: any) => t.tag_name),
        badges: dbProduct.badges?.map((b: any) => ({
            badgeId: b.badge_id,
            badgeName: b.badge_name,
            textColor: b.text_color,
            backgroundColor: b.background_color
        })),
        variations: dbProduct.variations?.map((v: any, idx: number) => ({
            variationId: idx, // frontend temp id
            stockQuantity: v.stock_quantity,
            mediaId: v.media_id || undefined,
            attributes: v.attributes?.map((va: any) => ({
                attributeName: va.attribute_name,
                value: va.value
            })) || []
        })),
        // Media groups mapping
        mediaGroup: {
            attributeNames: dbProduct.media_groups?.[0]?.attributes?.map(attr => attr.attribute_name) || [],
            separatePages: dbProduct.media_groups?.[0]?.seperate_pages || false,
            combinations: dbProduct.media_groups?.[0]?.combinations?.map(comb => ({
                id: comb.combination_id,
                attributes: comb.values.map(val => ({
                    attributeId: val.attribute_id,
                    attributeName: dbProduct.media_groups[0].attributes
                        .find(attr => attr.attribute_id === val.attribute_id)?.attribute_name || '',
                    valueId: val.value_id,
                    value: val.value
                })),
                attributeValues: comb.values.map(val => val.value),
                mediaIds: comb.media_items?.map(media => media.media_id) || []
            })) || []
        }
    };
}

const getById = <T extends { id: string | number }>(list: T[], id: string | number): T | undefined => {
  return list.find(item => item.id === id);
};

function transformDBProduct(raw: DBProduct |PublicDatabaseProduct): Product {
  // Helper: map raw media
  const mapMedia = (m: any): MediaItem => ({
    url: m.url,
    altText: m.alt_text,
    mediaId: m.media_id,
    createdAt: m.created_at,
  });

  // Map attributes
  let attributes: ProductAttribute[]=[]
  if(raw.attributes)
    attributes = raw.attributes.map((attr: any) => ({
    attributeName: attr.attribute_name,
    productId: attr.product_id,
    attributeId: attr.attribute_id,
    attributeType: attr.attribute_type,
    values: attr.values.map((val: any) => ({
      value: val.value,
      attributeId: val.attribute_id,
      mediaId: val.media_id,
      valueId: val.value_id,
      color_code: val.color_code,
      media: val.media ? mapMedia(val.media) : null,
    })),
  }));

  // Lookup map for (attributeId,valueId) => {attributeName,value}
  const valueLookup = new Map<string, { attributeName: string; value: string }>();
  attributes.forEach(attr => {
    attr.values.forEach(val => {
      valueLookup.set(`${attr.attributeId}_${val.valueId}`, {
        attributeName: attr.attributeName,
        value: val.value,
      });
    });
  });

  // Map variations
  let variations: Variation[] = []
  if(raw.variations)
  variations = raw.variations.map((v: any) => ({
    
    stockQuantity: v.stock_quantity,
    productId: v.product_id,
    variationId: v.variation_id,
    attributes: v.attributes.map((va: any) => {
      const key = `${va.attribute_id}_${va.value_id}`;
      const lookup = valueLookup.get(key);
      return {
        variationId: va.variation_id,
        attributeId: va.attribute_id,
        variationAttributeId: va.variation_attribute_id,
        valueId: va.value_id,
        attributeName: lookup?.attributeName ?? "",
        value: lookup?.value ?? "",
      };
    }),
    media: v.media_items? v.media_items.map(mapMedia):[],
  }));

  // Build final product
  return {
    productId: raw.product_id,
    mainMediaId:raw.main_media_id || null,
    productName: raw.product_name,
    price: raw.price,
    badges:raw.badges?.map(b=>({
      backgroundColor:b.background_color,
      badgeId:b.badge_id,
      badgeName:b.badge_name,
      textColor:b.text_color
    })),
    stockQuantity: raw.stock_quantity,
    maxSellingQuantity: raw.max_selling_quantity,
    discountPrice: raw.discount_price,
    discountEndTime: raw.discount_end_time,
    shortDescription: raw.short_description,
    description: raw.description,
    media:raw.media_items? raw.media_items.map(mapMedia):[],
    attributes,
    variations,
    mediaGroups:transformRawMediaGroupsToCamelCase(raw.media_groups),
    isInWishlist: typeof (raw as PublicDatabaseProduct).is_in_wishlist !== 'undefined' ? (raw as PublicDatabaseProduct).is_in_wishlist : false,
  };
}


const productToProductCardProps=(product:Product):ProductCartProps=>{
         return {
                    productName:product.productName,
                    productId:product.productId,
                    price:product.price,
                    stockQuantity:product.stockQuantity,
                    discountPrice:product.discountPrice,
                    productCardImage:backendApiUrl +"/"+ product.media.find(m=>m.mediaId===product.mainMediaId)?.url ||"",
                    badges:product.badges || [],
                    categories:[],
                    isInWishlist:product.isInWishlist 
            }
}

interface TransformedMediaGroup {
  attributes: ProductAttribute[];
  separatePages?: boolean;
  combinations: {
    combinationId: number;
    values: ProductAttributeValue[];
    media: MediaItem[];
  }[];
}

interface RawMediaGroup {
   
    group_id:number,
    product_id:number,
    seperate_pages?:boolean,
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
        created_at:string,  
    }[];      
    }[]
    
}
function transformRawMediaGroupsToCamelCase(rawMediaGroups: RawMediaGroup[]): TransformedMediaGroup[] {
  return rawMediaGroups.map(rawGroup => {
    // Transform attributes
    const transformedAttributes: ProductAttribute[] = (rawGroup.attributes || []).map((attr: any) => {
      const transformedValues: ProductAttributeValue[] = (attr.values || []).map((value: any) => {
        const transformedMedia = value.media ? {
          url: value.media.url,
          altText: value.media.alt_text,
          mediaId: value.media.media_id,
          createdAt: value.media.created_at
        } : null;

        return {
          value: value.value,
          attributeId: value.attribute_id,
          mediaId: value.media_id,
          valueId: value.value_id,
          colorCode: value.color_code,
          media: transformedMedia
        };
      });

      return {
        attributeName: attr.attribute_name,
        productId: attr.product_id,
        attributeId: attr.attribute_id,
        attributeType: attr.attribute_type,
        values: transformedValues
      };
    });

    // Transform combinations
    const transformedCombinations = (rawGroup.combinations || []).map((combination: any) => {
      const transformedCombinationValues: ProductAttributeValue[] = (combination.values || []).map((value: any) => {
        const transformedValueMedia = value.media ? {
          url: value.media.url,
          altText: value.media.alt_text,
          mediaId: value.media.media_id,
          createdAt: value.media.created_at
        } : null;

        return {
          value: value.value,
          attributeId: value.attribute_id,
          mediaId: value.media_id,
          valueId: value.value_id,
          colorCode: value.color_code,
          media: transformedValueMedia
        };
      });

      const transformedCombinationMedia: MediaItem[] = (combination.media_items || []).map((mediaItem: any) => ({
        url: mediaItem.url,
        altText: mediaItem.alt_text,
        mediaId: mediaItem.media_id,
        createdAt: mediaItem.created_at
      }));

      return {
        combinationId: combination.combination_id,
        values: transformedCombinationValues,
        media: transformedCombinationMedia
      };
    });

    return {
      attributes: transformedAttributes,
      separatePages: rawGroup.seperate_pages,
      combinations: transformedCombinations
    };
  });
}
export {productToProductCardProps,mapDbProductToProductCreate,backendApiUrl,generateRandomId,currency,getById,transformDBProduct}

