import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Editor } from "primereact/editor";
import { Tabs, Tab, Box } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { debounce } from 'lodash';
import { Plus, Trash2, Palette, Type, Image as ImageIcon,ChevronDown, ChevronUp, Zap, Copy, Check, AlertCircle } from 'lucide-react';

// Types and API
import { 
  Category, 
  ProductCreate, 
  ATTRIBUTE_TYPES, 
  AttributeType, 
  Attribute, 
  AttributeValue, 
  Media,
  VariationCreate, 
  Variation,  
  ProductAttribute,
  MediaGroupCombinationCreate,
  MediaGroupCombinationAttributeCreate
} from "../../../types";
import { 
  getCategories, 
  createProduct, 
  updateProduct, 
  getProductById, 
  MediaListResponse, 
  getAllMedia, 
  getAllCategories, 
  uploadMedia 
} from "../../../api";
import { backendApiUrl, generateRandomId, mapDbProductToProductCreate } from "../../../utils";

// Components
import MediaSelector from "../../MediaSelector";
import { CategoryTreeSelect } from "../../CategoriesSelect";
import { CancelIcon } from "../../Icons";

// Custom Hooks
const useProductForm = (mode: number, productId?: string) => {
  const [product, setProduct] = useState<ProductCreate | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [mediaList, setMediaList] = useState<MediaListResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        const [categoriesData, mediaData] = await Promise.all([
          getAllCategories(),
          getAllMedia()
        ]);
        
        setCategories(categoriesData);
        setMediaList(mediaData);

        if (mode === 1) {
          setProduct({
            productId: 0,
            productName: "",
            price: 0,
            stockQuantity: 0,
            attributes: [],
            mediaGroup:{
              attributeNames:[],
              separatePages:true,
              combinations:[],
            
            }
          });
        } else if (mode === 2 && productId) {
          const productData = await getProductById(parseInt(productId));
          const productCreate = mapDbProductToProductCreate(productData);
          
          // Process variations with proper IDs
          productCreate.variations = productData.variations?.map(v => ({
            variationId: v.variation_id || generateRandomId(),
            stockQuantity: v.stock_quantity,
            attributes: v.attributes.map(a => ({
              attributeName: productData.attributes
                .find(att => att.attribute_id === a.attribute_id)?.attribute_name ?? "",
              value: productData.attributes
                .find(att => att.attribute_id === a.attribute_id)
                ?.values.find(val => val.value_id === a.value_id)?.value ?? "",
              valueId: a.value_id,
              attributeId: a.attribute_id
            })),
            mediaId: v.media_items[0]?.media_id
          })) || [];

          // Ensure main media is set
          if (productCreate.media?.length && !productCreate.media.some(m => m.isMainMedia)) {
            productCreate.media[0].isMainMedia = true;
          }

          setProduct(productCreate);
        }
      } catch (err) {
        setError('Failed to load initial data');
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [mode, productId]);

  // Update selected categories when product categories change
  useEffect(() => {
    if (!product?.categoryIds || categories.length === 0) return;

    const matchedCategories = product.categoryIds.flatMap(categoryId => 
      categories.flatMap(category => 
        category.category_id === categoryId 
          ? [category] 
          : category.subcategories.filter(sub => sub.category_id === categoryId)
      )
    );

    setSelectedCategories(matchedCategories);
  }, [product?.categoryIds, categories]);

  const handleCategorySelect = useCallback((selected: Category[]) => {
    if (!product) return;
    
    setSelectedCategories(selected);
    setProduct(prev => prev ? {
      ...prev,
      categoryIds: selected.map(c => c.category_id)
    } : null);
  }, [product]);

  const submitProduct = async () => {
    if (!product) return;

    setLoading(true);
    setError(null);

    try {
      // Process images in descriptions
      const [description, shortDescription] = await Promise.all([
        processDescriptionImages(product.description || ""),
        processDescriptionImages(product.shortDescription || "")
      ]);

      const productData = { ...product, description, shortDescription };

      if (mode === 2 && productId) {
        await updateProduct(productData, productId);
      } else {
        await createProduct(productData);
      }

      navigate("/admin/products");
    } catch (err) {
      setError('Failed to save product');
      console.error('Error saving product:', err);
    } finally {
      setLoading(false);
    }
  };

  return {
    product,
    setProduct,
    selectedCategories,
    categories,
    mediaList,
    loading,
    error,
    handleCategorySelect,
    submitProduct
  };
};

// Image Processing Utility
const processDescriptionImages = async (description: string): Promise<string> => {
  const regex = /<img[^>]+src="(data:image\/[^"]+)"[^>]*>/g;
  let updatedDescription = description;
  const replacements: { original: string; replacement: string }[] = [];

  let match;
  while ((match = regex.exec(description)) !== null) {
    const [fullMatch, dataUrl] = match;

    try {
      // Convert data URL to File
      const arr = dataUrl.split(",");
      const mimeMatch = arr[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
      const bstr = atob(arr[1]);
      const u8arr = new Uint8Array(bstr.length);
      
      for (let i = 0; i < bstr.length; i++) {
        u8arr[i] = bstr.charCodeAt(i);
      }

      const file = new File([u8arr], `upload_${Date.now()}.png`, { type: mime });
      const media = await uploadMedia(file);
      const newTag = fullMatch.replace(dataUrl, `${backendApiUrl}/${media.url}`);

      replacements.push({ original: fullMatch, replacement: newTag });
    } catch (err) {
      console.error("Failed to upload image:", err);
    }
  }

  // Apply all replacements
  for (const { original, replacement } of replacements) {
    updatedDescription = updatedDescription.replace(original, replacement);
  }

  return updatedDescription;
};



const BadgesManager = React.memo(({ 
  product, 
  setProduct 
}: { 
  product: any; 
  setProduct: (product: any) => void 
}) => {
  const [newBadge, setNewBadge] = useState({
    name: '',
    backgroundColor: '#000000',
    textColor: '#ffffff'
  });

  const generateBadgeId = useCallback(() => {
    return product.badges && product.badges.length > 0
      ? Math.max(...product.badges.map((badge: any) => badge.badgeId)) + 1
      : 1;
  }, [product.badges]);

  const addBadge = useCallback(() => {
    if (!newBadge.name.trim()) {
      alert('Please enter a badge name.');
      return;
    }

    const badge = {
      badgeId: generateBadgeId(),
      badgeName: newBadge.name.trim(),
      backgroundColor: newBadge.backgroundColor,
      textColor: newBadge.textColor,
    };

    setProduct({
      ...product,
      badges: [...(product.badges || []), badge]
    });

    setNewBadge({ name: '', backgroundColor: '#000000', textColor: '#ffffff' });
  }, [product, newBadge, generateBadgeId, setProduct]);

  const removeBadge = useCallback((badgeId: number) => {
    setProduct({
      ...product,
      badges: product.badges?.filter((badge: any) => badge.badgeId !== badgeId) || []
    });
  }, [product, setProduct]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">Product Badges</h3>
        <p className="text-xs text-gray-600">
          Create badges to highlight features
        </p>
      </div>

      {/* Existing Badges */}
      <div className="space-y-2 max-h-40 overflow-y-auto">
        {product.badges?.map((badge: any) => (
          <div 
            key={badge.badgeId}
            className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-2"
          >
            <div 
              className="px-2 py-1 rounded text-xs font-medium flex-1 mr-2"
              style={{ 
                backgroundColor: badge.backgroundColor,
                color: badge.textColor
              }}
            >
              {badge.badgeName}
            </div>
            <button
              onClick={() => removeBadge(badge.badgeId)}
              className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
              aria-label="Remove badge"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Add New Badge - Compact Form */}
      <div className="border-t pt-3">
        <div className="space-y-3">
          {/* Badge Name */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Badge Text
            </label>
            <input
              type="text"
              value={newBadge.name}
              onChange={(e) => setNewBadge(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Sale, New"
              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Color Selection - Compact */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Background
              </label>
              <input
                type="color"
                value={newBadge.backgroundColor}
                onChange={(e) => setNewBadge(prev => ({ ...prev, backgroundColor: e.target.value }))}
                className="w-full h-8 border border-gray-300 rounded cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Text Color
              </label>
              <input
                type="color"
                value={newBadge.textColor}
                onChange={(e) => setNewBadge(prev => ({ ...prev, textColor: e.target.value }))}
                className="w-full h-8 border border-gray-300 rounded cursor-pointer"
              />
            </div>
          </div>

          {/* Preview */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Preview:</span>
            <div 
              className="px-2 py-1 rounded text-xs font-medium"
              style={{ 
                backgroundColor: newBadge.backgroundColor,
                color: newBadge.textColor
              }}
            >
              {newBadge.name || 'Sample'}
            </div>
          </div>

          {/* Add Button */}
          <button
            onClick={addBadge}
            disabled={!newBadge.name.trim()}
            className="w-full py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-1"
          >
            <Plus size={14} />
            Add Badge
          </button>
        </div>
      </div>

      {/* Empty State */}
      {(!product.badges || product.badges.length === 0) && (
        <div className="text-center py-3">
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <Palette size={16} className="text-gray-400 mx-auto mb-1" />
            <p className="text-xs text-gray-500">
              No badges yet
            </p>
          </div>
        </div>
      )}
    </div>
  );
});



interface AttributesManagerProps {
  product: ProductCreate;
  setProduct: (product: ProductCreate) => void;
  media: any[];
}
interface AttributeTypeConfig {
  value: 'label' | 'color' | 'pattern';
  label: string;
  icon: React.ComponentType<any>;
  description: string;
}
const AttributesManager = React.memo(({ 
  product, 
  setProduct, 
  media 
}: AttributesManagerProps) => {
  const [expandedAttribute, setExpandedAttribute] = useState<number | null>(null);

  const generateRandomId = (): number => Math.floor(Math.random() * 1000000) + 1;

  const ATTRIBUTE_TYPES: AttributeTypeConfig[] = [
    { value: 'label', label: 'Text', icon: Type, description: 'Text-based options' },
    { value: 'color', label: 'Color', icon: Palette, description: 'Color swatches' },
    { value: 'pattern', label: 'Pattern', icon: ImageIcon, description: 'Image patterns' },
  ];

  const syncVariationsWithAttributes = useCallback((
    attributes: Attribute[],
    variations: VariationCreate[] | undefined
  ): VariationCreate[] => {
    if (!variations) return [];

    return variations.map(variation => {
      const variationAttrsMap = new Map(
        variation.attributes.map(attr => [attr.attributeId, attr])
      );

      return {
        ...variation,
        attributes: attributes.map(attr => {
          const existing = variationAttrsMap.get(attr.attributeId);
          const matchedValue = attr.values.find(v => v.valueId === existing?.valueId);

          if (existing && matchedValue) {
            return {
              ...existing,
              attributeName: attr.attributeName,
              value: matchedValue.value,
              valueId: matchedValue.valueId
            };
          }

          return {
            attributeId: attr.attributeId,
            attributeName: attr.attributeName,
            valueId: attr.values[0]?.valueId || generateRandomId(),
            value: attr.values[0]?.value || ""
          };
        }),
      };
    });
  }, []);

  const isAttributeNameValid = useCallback((attribute: Attribute): boolean => {
    if (!attribute.attributeName.trim()) return false;
    
    return !product.attributes?.some(
      (pAttr: Attribute) => 
        pAttr.attributeName.toLowerCase() === attribute.attributeName.toLowerCase() && 
        pAttr.attributeId !== attribute.attributeId
    );
  }, [product.attributes]);

  const isValueValid = useCallback((attribute: Attribute, value: AttributeValue): boolean => {
    if (!value.value.trim()) return false;
    
    return !attribute.values.some(
      (v: AttributeValue) => 
        v.value.toLowerCase() === value.value.toLowerCase() && 
        v.valueId !== value.valueId
    );
  }, []);

  const handleAddAttribute = useCallback(() => {
    const newAttribute: Attribute = {
      attributeId: generateRandomId(),
      attributeName: "",
      attributeType: "label",
      values: [{ valueId: generateRandomId(), value: "" }],
    };

    const updatedAttributes = [...(product.attributes || []), newAttribute];
    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    
    setProduct({ 
      ...product, 
      attributes: updatedAttributes, 
      variations: updatedVariations 
    });

    setExpandedAttribute(newAttribute.attributeId);
  }, [product, setProduct, syncVariationsWithAttributes]);

  const handleRemoveAttribute = useCallback((attributeId: number) => {
    const updatedAttributes = product.attributes?.filter(a => a.attributeId !== attributeId) || [];
    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    
    setProduct({ 
      ...product, 
      attributes: updatedAttributes, 
      variations: updatedVariations 
    });

    if (expandedAttribute === attributeId) {
      setExpandedAttribute(null);
    }
  }, [product, setProduct, syncVariationsWithAttributes, expandedAttribute]);

  const updateAttribute = useCallback((attributeId: number, updates: Partial<Attribute>) => {
    const updatedAttributes = product.attributes?.map(a =>
      a.attributeId === attributeId ? { ...a, ...updates } : a
    ) || [];

    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    setProduct({ ...product, attributes: updatedAttributes, variations: updatedVariations });
  }, [product, setProduct, syncVariationsWithAttributes]);

  const handleAddValue = useCallback((attributeId: number) => {
    const newValue: AttributeValue = { 
      valueId: generateRandomId(), 
      value: "" 
    };

    const updatedAttributes = product.attributes?.map(a =>
      a.attributeId === attributeId 
        ? { ...a, values: [...a.values, newValue] } 
        : a
    ) || [];

    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    setProduct({ ...product, attributes: updatedAttributes, variations: updatedVariations });
  }, [product, setProduct, syncVariationsWithAttributes]);

  const handleValueChange = useCallback((
    attributeId: number, 
    valueId: number, 
    field: keyof AttributeValue, 
    newValue: string
  ) => {
    const updatedAttributes = product.attributes?.map(a =>
      a.attributeId === attributeId
        ? {
            ...a,
            values: a.values.map(v =>
              v.valueId === valueId ? { ...v, [field]: newValue } : v
            )
          }
        : a
    ) || [];

    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    setProduct({ ...product, attributes: updatedAttributes, variations: updatedVariations });
  }, [product, setProduct, syncVariationsWithAttributes]);

  const handleValueDelete = useCallback((attributeId: number, valueId: number) => {
    const updatedAttributes = product.attributes?.map(a =>
      a.attributeId === attributeId
        ? a.values.length === 1
          ? a
          : { ...a, values: a.values.filter(v => v.valueId !== valueId) }
        : a
    ) || [];

    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    setProduct({ ...product, attributes: updatedAttributes, variations: updatedVariations });
  }, [product, setProduct, syncVariationsWithAttributes]);

  const handleDuplicateAttribute = useCallback((attribute: Attribute) => {
    const newAttribute: Attribute = {
      ...attribute,
      attributeId: generateRandomId(),
      attributeName: `${attribute.attributeName} Copy`,
      values: attribute.values.map(v => ({ ...v, valueId: generateRandomId() }))
    };

    const updatedAttributes = [...(product.attributes || []), newAttribute];
    const updatedVariations = syncVariationsWithAttributes(updatedAttributes, product.variations);
    
    setProduct({ 
      ...product, 
      attributes: updatedAttributes, 
      variations: updatedVariations 
    });

    setExpandedAttribute(newAttribute.attributeId);
  }, [product, setProduct, syncVariationsWithAttributes]);

  const totalPossibleVariations = useMemo(() => {
    if (!product.attributes?.length) return 0;
    return product.attributes.reduce((total: number, attr: Attribute) => 
      total * Math.max(attr.values.length, 1), 1
    );
  }, [product.attributes]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Product Attributes</h2>
          <p className="text-sm text-gray-600 mt-1">
            Define attributes that will be used to create product variations
          </p>
        </div>
        <div className="text-sm font-medium text-gray-700 bg-gray-100 px-3 py-1 rounded-full">
          {totalPossibleVariations} possible variation(s)
        </div>
      </div>

      {/* Attributes List */}
      <div className="space-y-3">
        {product.attributes?.map((attribute) => (
          <div 
            key={attribute.attributeId}
            className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow"
          >
            {/* Attribute Header */}
            <div 
              className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => setExpandedAttribute(
                expandedAttribute === attribute.attributeId ? null : attribute.attributeId
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${
                    isAttributeNameValid(attribute) ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                  }`}>
                    {React.createElement(
                      ATTRIBUTE_TYPES.find(t => t.value === attribute.attributeType)!.icon, 
                      { size: 20 }
                    )}
                  </div>
                  <div onClick={(e)=>e.stopPropagation()}  className="min-w-0 flex-1">
                    <input
                      type="text"
                      
                      value={attribute.attributeName}
                      onChange={(e) => {
                        
                        updateAttribute(attribute.attributeId, { attributeName: e.target.value })
                      }}
                      placeholder="Attribute name (e.g., Color, Size)"
                      className={`text-lg font-medium bg-transparent border-none focus:outline-none focus:ring-0 w-full truncate ${
                        !isAttributeNameValid(attribute) ? 'text-red-600' : 'text-gray-900'
                      }`}
                    />
                    {!isAttributeNameValid(attribute) && (
                      <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                        <AlertCircle size={14} />
                        {!attribute.attributeName.trim() 
                          ? "Attribute name is required" 
                          : "Attribute name already exists"
                        }
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                  <span className="text-sm text-gray-500 whitespace-nowrap">
                    {attribute.values.length} option(s)
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDuplicateAttribute(attribute);
                    }}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Duplicate attribute"
                  >
                    <Copy size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveAttribute(attribute.attributeId);
                    }}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                  <div className={`transform transition-transform ${
                    expandedAttribute === attribute.attributeId ? 'rotate-180' : ''
                  }`}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M8 11L3 6h10l-5 5z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Expanded Content */}
            {expandedAttribute === attribute.attributeId && (
              <div className="px-4 pb-4 border-t border-gray-200 pt-4 space-y-6">
                {/* Display Type Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Display Type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {ATTRIBUTE_TYPES.map((type) => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => updateAttribute(attribute.attributeId, { 
                            attributeType: type.value
                          })}
                          className={`flex flex-col items-center p-4 border-2 rounded-lg transition-all ${
                            attribute.attributeType === type.value
                              ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <Icon size={24} className="mb-2" />
                          <span className="font-medium text-sm">{type.label}</span>
                          <span className="text-xs text-gray-500 mt-1 text-center">
                            {type.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Options Management */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-medium text-gray-700">
                      Options
                    </label>
                    <span className="text-sm text-gray-500">
                      {attribute.values.filter(v => v.value.trim()).length} valid option(s)
                    </span>
                  </div>
                  
                  <div className="space-y-3 max-h-60 overflow-y-auto p-1">
                    {attribute.values.map((value) => (
                      <div 
                        key={value.valueId} 
                        className={`flex items-center gap-3 p-3 border rounded-lg transition-all ${
                          isValueValid(attribute, value) 
                            ? 'border-gray-200 hover:border-gray-300' 
                            : 'border-red-300 bg-red-50'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={value.value}
                            onChange={(e) => handleValueChange(
                              attribute.attributeId, 
                              value.valueId, 
                              "value", 
                              e.target.value
                            )}
                            placeholder="Enter option value..."
                            className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
                              isValueValid(attribute, value) ? 'border-gray-300' : 'border-red-500'
                            }`}
                          />
                          {!isValueValid(attribute, value) && (
                            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                              <AlertCircle size={12} />
                              {!value.value.trim() ? "Value is required" : "Value must be unique"}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {attribute.attributeType === "color" && (
                            <div className="relative">
                              <input
                                type="color"
                                value={value.colorCode || "#000000"}
                                onChange={(e) => handleValueChange(
                                  attribute.attributeId, 
                                  value.valueId, 
                                  "colorCode", 
                                  e.target.value
                                )}
                                className="w-10 h-10 border border-gray-300 rounded-lg cursor-pointer"
                              />
                            </div>
                          )}
                          
                          {attribute.attributeType === "pattern" && (
                            <div className="w-20" style={{ minWidth: '80px' }}>
                              {/* Replace with your actual MediaSelector component */}
                              {/* <div className="text-xs text-gray-500">Media selector</div> */}
                                <MediaSelector
                                loading={false}
                                singular
                                mediaList={media}
                                selectedIds={value.mediaId? [value.mediaId] : []}
                                onChangeSelected={(ids: number[]) => {
                                handleValueChange(attribute.attributeId, value.valueId, "mediaId", ids[0]?.toString() || "");
                              }}
                            />
                            </div>
                          )}

                          {attribute.values.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleValueDelete(attribute.attributeId, value.valueId)}
                              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="Remove value"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddValue(attribute.attributeId)}
                    className="w-full mt-3 py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors text-gray-600 hover:text-gray-800 flex items-center justify-center gap-2"
                  >
                    <Plus size={16} />
                    Add Option
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add Attribute Button */}
      <button
        type="button"
        onClick={handleAddAttribute}
        className="w-full py-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors text-gray-600 hover:text-gray-800 flex items-center justify-center gap-2 group"
      >
        <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-gray-200 transition-colors">
          <Plus size={20} />
        </div>
        <span className="font-medium">Add New Attribute</span>
      </button>

      {/* Success Message */}
      {product.attributes && product.attributes.length > 0 && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
              <Check size={20} className="text-blue-600" />
            </div>
            <div>
              <h4 className="font-medium text-blue-900">Ready to create variations</h4>
              <p className="text-sm text-blue-700">
                You have {product.attributes.length} attribute(s) defined. 
                You can create up to {totalPossibleVariations} unique variations.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});




const VariationsManager = React.memo(({ 
  product, 
  setProduct, 
  media 
}: { 
  product: any;
  setProduct: (product: any) => void;
  media: any[];
}) => {
  const [bulkEdit, setBulkEdit] = useState<{ stock?: number }>({});
  const [expandedVariations, setExpandedVariations] = useState<Set<number>>(new Set());

  const generateRandomId = () => Math.floor(Math.random() * 1000000) + 1;

  // Toggle variation expansion
  const toggleVariationExpansion = useCallback((variationId: number) => {
    setExpandedVariations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(variationId)) {
        newSet.delete(variationId);
      } else {
        newSet.add(variationId);
      }
      return newSet;
    });
  }, []);

  // Expand/Collapse all
  const expandAll = useCallback(() => {
    if (!product.variations?.length) return;
    setExpandedVariations(new Set(product.variations.map((v: any) => v.variationId)));
  }, [product.variations]);

  const collapseAll = useCallback(() => {
    setExpandedVariations(new Set());
  }, []);

  // Check if a variation combination already exists
  const isDuplicateVariation = useCallback((attributes: any[], existingVariations: any[], excludeVariationId?: number) => {
    if (!existingVariations || existingVariations.length === 0) return false;
    
    const combinationKey = attributes
      .sort((a, b) => a.attributeId - b.attributeId)
      .map(attr => `${attr.attributeId}:${attr.valueId}`)
      .join('|');

    return existingVariations.some(variation => {
      if (excludeVariationId && variation.variationId === excludeVariationId) return false;
      
      const variationKey = variation.attributes
        .sort((a: any, b: any) => a.attributeId - b.attributeId)
        .map((attr: any) => `${attr.attributeId}:${attr.valueId}`)
        .join('|');
      return variationKey === combinationKey;
    });
  }, []);

  // Check if all possible variations are already created
  const areAllVariationsCreated = useCallback(() => {
    if (!product.attributes?.length || !product.variations) return false;
    
    const totalPossible = product.attributes.reduce((total: number, attr: any) => 
      total * Math.max(attr.values.length, 1), 1
    );
    
    return product.variations.length >= totalPossible;
  }, [product.attributes, product.variations]);

  const changeAttributeValue = useCallback((variationId: number, attributeId: number, newValue: string) => {
    if (!product.attributes || !product.variations) return;

    const attribute = product.attributes.find((attr: any) => attr.attributeId === attributeId);
    const valueObj = attribute?.values.find((v: any) => v.value === newValue);
    
    if (!valueObj || !attribute) return;

    // Create the updated attributes array for this variation
    const updatedAttributesForThisVariation = product.variations
      .find((v: any) => v.variationId === variationId)
      .attributes.map((attr: any) =>
        attr.attributeId === attributeId 
          ? { ...attr, valueId: valueObj.valueId, value: valueObj.value }
          : attr
      );

    // Check if this change would create a duplicate
    const wouldBeDuplicate = isDuplicateVariation(
      updatedAttributesForThisVariation,
      product.variations,
      variationId
    );

    if (wouldBeDuplicate) {
      alert('This combination already exists! Please choose a different option.');
      return;
    }

    const updatedVariations = product.variations.map((variation: any) => {
      if (variation.variationId === variationId) {
        const updatedAttributes = variation.attributes.map((attr: any) =>
          attr.attributeId === attributeId
            ? { 
                ...attr, 
                value: valueObj.value,
                valueId: valueObj.valueId 
              }
            : attr
        );
        return { ...variation, attributes: updatedAttributes };
      }
      return variation;
    });

    setProduct({ ...product, variations: updatedVariations });
  }, [product, setProduct, isDuplicateVariation]);

  const removeVariation = useCallback((variationId: number) => {
    setProduct({
      ...product,
      variations: product.variations?.filter((v: any) => v.variationId !== variationId) || []
    });
    // Remove from expanded set
    setExpandedVariations(prev => {
      const newSet = new Set(prev);
      newSet.delete(variationId);
      return newSet;
    });
  }, [product, setProduct]);

  const updateVariationField = useCallback((variationId: number, field: string, value: any) => {
    setProduct({
      ...product,
      variations: product.variations?.map((v: any) =>
        v.variationId === variationId
          ? { ...v, [field]: value }
          : v
      ) || []
    });
  }, [product, setProduct]);

  const addVariation = useCallback(() => {
    if (!product.attributes?.length) return;

    const newVariation = {
      variationId: generateRandomId(),
      stockQuantity: 1,
      attributes: product.attributes.map((attr: any) => ({
        attributeId: attr.attributeId,
        attributeName: attr.attributeName,
        valueId: attr.values[0]?.valueId || generateRandomId(),
        value: attr.values[0]?.value || ""
      }))
    };

    // Check if this new variation would be a duplicate (only if there are existing variations)
    if (product.variations && product.variations.length > 0) {
      if (isDuplicateVariation(newVariation.attributes, product.variations)) {
        alert('This variation combination already exists!');
        return;
      }
    }

    setProduct({
      ...product,
      variations: [...(product.variations || []), newVariation]
    });

    // Auto-expand the new variation
    setExpandedVariations(prev => new Set(prev).add(newVariation.variationId));
  }, [product, setProduct, isDuplicateVariation]);

  const generateAllVariations = useCallback(() => {
    if (!product.attributes?.length) return;

    const generateCombinations = (attributes: any[]): any[] => {
      const result: any[] = [];
      const existingCombinations = new Set();
      
      // Add existing variations to the set
      if (product.variations) {
        product.variations.forEach((variation: any) => {
          const key = variation.attributes
            .sort((a: any, b: any) => a.attributeId - b.attributeId)
            .map((attr: any) => `${attr.attributeId}:${attr.valueId}`)
            .join('|');
          existingCombinations.add(key);
        });
      }

      const generate = (current: any[], index: number) => {
        if (index === attributes.length) {
          const combinationKey = current
            .map((value, i) => `${attributes[i].attributeId}:${value.valueId}`)
            .join('|');

          // Only add if it doesn't already exist
          if (!existingCombinations.has(combinationKey)) {
            result.push({
              variationId: generateRandomId(),
              stockQuantity: 1,
              attributes: current.map((value, i) => ({
                attributeId: attributes[i].attributeId,
                attributeName: attributes[i].attributeName,
                valueId: value.valueId,
                value: value.value
              }))
            });
          }
          return;
        }

        attributes[index].values.forEach((value: any) => {
          generate([...current, value], index + 1);
        });
      };

      generate([], 0);
      return result;
    };

    const newVariations = generateCombinations(product.attributes);
    
    if (newVariations.length === 0) {
      alert('All possible variations have already been created!');
      return;
    }

    // Replace the variations with only the new ones (don't combine with existing)
    setProduct({ 
      ...product, 
      variations: newVariations 
    });

    // Auto-expand all new variations
    const newVariationIds = newVariations.map((v: any) => v.variationId);
    setExpandedVariations(new Set(newVariationIds));
  }, [product, setProduct]);

  const duplicateVariation = useCallback((variation: any) => {
    const newVariation = {
      ...variation,
      variationId: generateRandomId(),
      stockQuantity: 1 // Reset stock for duplicate
    };

    // Check if duplicate would create a copy with same attributes
    if (isDuplicateVariation(newVariation.attributes, product.variations || [])) {
      alert('This variation combination already exists!');
      return;
    }

    setProduct({
      ...product,
      variations: [...(product.variations || []), newVariation]
    });

    // Auto-expand the duplicated variation
    setExpandedVariations(prev => new Set(prev).add(newVariation.variationId));
  }, [product, setProduct, isDuplicateVariation]);

  const applyBulkEdit = useCallback(() => {
    if (!product.variations) return;

    const updatedVariations = product.variations.map((variation: any) => ({
      ...variation,
      ...(bulkEdit.stock !== undefined && { stockQuantity: Math.max(0, bulkEdit.stock) }),
    }));

    setProduct({ ...product, variations: updatedVariations });
    setBulkEdit({});
  }, [product, setProduct, bulkEdit]);

  const totalStock = useMemo(() => 
    product.variations?.reduce((sum: number, v: any) => sum + v.stockQuantity, 0) || 0
  , [product.variations]);

  const totalPossibleVariations = useMemo(() => {
    if (!product.attributes?.length) return 0;
    return product.attributes.reduce((total: number, attr: any) => 
      total * Math.max(attr.values.length, 1), 1
    );
  }, [product.attributes]);

  const createdVariationsCount = product.variations?.length || 0;

  if (!product.attributes?.length) {
    return (
      <div className="text-center py-12">
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 max-w-md mx-auto">
          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={24} className="text-yellow-600" />
          </div>
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">
            No Attributes Defined
          </h3>
          <p className="text-yellow-700 mb-4">
            You need to create attributes first before managing variations.
          </p>
          <p className="text-sm text-yellow-600">
            Go to the Attributes tab to define product attributes like Size, Color, etc.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Product Variations</h2>
          <p className="text-sm text-gray-600 mt-1">
            Manage different combinations of attributes with individual inventory
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">
            <span className="font-semibold">{createdVariationsCount}</span> / {totalPossibleVariations} created
          </div>
          <div className="flex gap-2">
            <button
              onClick={expandAll}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-gray-100 rounded-full h-2">
        <div 
          className="bg-green-500 h-2 rounded-full transition-all duration-300"
          style={{ 
            width: `${Math.min(100, (createdVariationsCount / totalPossibleVariations) * 100)}%` 
          }}
        />
      </div>

      {/* Bulk Actions */}
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700">Bulk Edit Stock:</span>
          <input
            type="number"
            placeholder="Set all stock"
            value={bulkEdit.stock || ''}
            onChange={(e) => setBulkEdit(prev => ({ ...prev, stock: e.target.valueAsNumber }))}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-32"
            min="0"
          />
          <button
            onClick={applyBulkEdit}
            disabled={!bulkEdit.stock}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm"
          >
            Apply to All
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={generateAllVariations}
          disabled={areAllVariationsCreated()}
          className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
        >
          <Zap size={16} />
          Generate All Variations
        </button>
        <button
          onClick={addVariation}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus size={16} />
          Add Single Variation
        </button>
      </div>

      {/* All Variations Created Message */}
      {areAllVariationsCreated() && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Check size={20} className="text-green-600" />
            </div>
            <div>
              <h4 className="font-medium text-green-900">All variations created!</h4>
              <p className="text-sm text-green-700">
                You've created all {totalPossibleVariations} possible variations. Your product is ready!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Variations List - Collapsible Cards */}
      <div className="space-y-4">
        {product.variations?.map((variation: any, index: number) => {
          const isExpanded = expandedVariations.has(variation.variationId);
          const combinationName = variation.attributes
            .map((attr: any) => attr.value)
            .join(' / ');

          return (
            <div 
              key={variation.variationId}
              className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden transition-all hover:shadow-md"
            >
              {/* Variation Header */}
              <div 
                className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleVariationExpansion(variation.variationId)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <span className="text-blue-600 font-semibold text-sm">{index + 1}</span>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{combinationName}</h3>
                      <p className="text-sm text-gray-500">
                        Stock: <span className="font-semibold">{variation.stockQuantity}</span> units
                        {variation.mediaId && <span className="ml-3">• Has image</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateVariation(variation);
                        }}
                        className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200"
                        title="Duplicate variation"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeVariation(variation.variationId);
                        }}
                        className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
                        title="Remove variation"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                      <ChevronDown size={20} className="text-gray-600" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Expandable Content */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-gray-200 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Attributes Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Attribute Combinations
                      </label>
                      <div className="space-y-3">
                        {product.attributes?.map((attr: any) => {
                          const variationAttr = variation.attributes.find((a: any) => a.attributeId === attr.attributeId);
                          return (
                            <div key={attr.attributeId} className="flex items-center gap-3">
                              <span className="font-medium text-gray-700 min-w-[80px] text-sm">
                                {attr.attributeName}:
                              </span>
                              <select
                                value={variationAttr?.value || ""}
                                onChange={(e) => changeAttributeValue(
                                  variation.variationId,
                                  attr.attributeId,
                                  e.target.value
                                )}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                              >
                                <option value="">Select {attr.attributeName}</option>
                                {attr.values.map((value: any) => (
                                  <option key={value.valueId} value={value.value}>
                                    {value.value}
                                    {attr.attributeType === 'color' && value.colorCode && (
                                      <span> ({value.colorCode})</span>
                                    )}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Inventory & Media */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Stock Quantity
                        </label>
                        <input
                          type="number"
                          value={variation.stockQuantity}
                          onChange={(e) => updateVariationField(variation.variationId, 'stockQuantity', Math.max(0, e.target.valueAsNumber))}
                          min="0"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Variation Image
                        </label>
                        <MediaSelector
                          loading={false}
                          singular
                          selectedIds={variation.mediaId ? [variation.mediaId] : []}
                          onChangeSelected={(ids: number[]) => {
                            updateVariationField(variation.variationId, 'mediaId', ids[0]);
                          }}
                          mediaList={media}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {!product.variations?.length && (
        <div className="text-center py-12">
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-8 max-w-md mx-auto">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={24} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              No variations created
            </h3>
            <p className="text-gray-500 mb-4">
              Use the buttons above to generate variations or add them manually
            </p>
          </div>
        </div>
      )}

      {/* Summary */}
      {product.variations && product.variations.length > 0 && (
        <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
          <span>
            Showing {createdVariationsCount} variation(s)
          </span>
          <span>
            Total inventory: <strong>{totalStock}</strong> units
          </span>
        </div>
      )}
    </div>
  );
});


interface CombinationManagerProps {
  product: ProductCreate;
  setProduct: (product: any) => void;
  media: any[];
}

const CombinationManager = ({ product, setProduct, media }: CombinationManagerProps) => {
  const [selectedAttributes, setSelectedAttributes] = useState<number[]>(() => {
  if (!product.mediaGroup?.attributeNames?.length) return [];
  
  return product.attributes
    ?.filter(attr => product.mediaGroup.attributeNames.includes(attr.attributeName))
    .map(attr => attr.attributeId) || [];
});
  const [combinations, setCombinations] = useState<MediaGroupCombinationCreate[]>(product.mediaGroup?.combinations || []);
  const [expandedCombinations, setExpandedCombinations] = useState<MediaGroupCombinationCreate[]>(product.mediaGroup?.combinations || []);
  const isInitial = useRef(true);
  console.log("initial combinations",combinations)
  console.log("initial media list ",media)

  const toggleAttribute = (attributeId: number) => {
  if (!product.attributes) return;

  const selectedAttributesIds = selectedAttributes.includes(attributeId)
    ? selectedAttributes.filter(id => id !== attributeId)
    : [...selectedAttributes, attributeId];

  // Use selectedAttributesIds (the new list)
  const selectedAttributesNames = product.attributes
    .filter(attr => selectedAttributesIds.includes(attr.attributeId))
    .map(attr => attr.attributeName);

  setSelectedAttributes(selectedAttributesIds);
  console.log("selected attributes IDs", selectedAttributesIds);
  console.log("selected attributes names", selectedAttributesNames);

  setProduct({
    ...product,
    mediaGroup: {
      ...product.mediaGroup,
      attributeNames: selectedAttributesNames,
    },
  });
};


  const toggleCombination = (combId: number) => {
    const combination = combinations.find(comb=>comb.id===combId)
    console.log("toggling combination",combination)
    if(!combination) return
    const x = expandedCombinations.find(c=>c.id===combination.id)
    if(x){
      console.log("collapsing",combination)
      setExpandedCombinations(prev=>prev.filter(c=>c.id!==combination.id))
    }
    else{
      console.log("expanding",combination)
      setExpandedCombinations(prev=>[...prev,combination])
    }    
  };

  // Generate all possible combinations when selected attributes change
  useEffect(() => {
  // 🔥 Skip first run (when loading old product)
  if (isInitial.current) {
    isInitial.current = false;
    return;
  }

  if (!selectedAttributes.length) {
    setCombinations([]);
    setExpandedCombinations([]);
    return;
  }

  const generateCombinations = () => {
    const selectedAttrs = product.attributes?.filter((attr: Attribute) =>
      selectedAttributes.includes(attr.attributeId)
    ) || [];

    if (selectedAttrs.length === 0) return [];

    const attributeValues = selectedAttrs.map((attr: any) =>
      attr.values.map((value: any) => ({
        attributeId: attr.attributeId,
        attributeName: attr.attributeName,
        valueId: value.valueId,
        value: value.value
      }))
    );

    const cartesianProduct = (...arrays: any[]) =>
      arrays.reduce(
        (acc, curr) => acc.flatMap((a: any) => curr.map((c: any) => [...a, c])),
        [[]]
      );

    const allCombinations = cartesianProduct(...attributeValues).map(
      (attributes: any[], index: number) => ({
        id: Date.now() + index,
        attributes,
        mediaIds: null
      })
    );

    return allCombinations;
  };

  const newCombinations = generateCombinations();
  setCombinations(newCombinations);

  if (newCombinations.length > 0) {
    setExpandedCombinations(newCombinations);
  }
}, [selectedAttributes, product.attributes]);

  const handleMediaChange = (combId: number, mediaIds: number[] | null) => {
    setCombinations(prev =>
      prev.map(comb =>
        comb.id === combId ? { ...comb, mediaIds:mediaIds || [] } : comb
      )
    );
  };
  useEffect(()=>{
    setProduct({...product,mediaGroup:{...product.mediaGroup,combinations}})  
    console.log("updating product media group",combinations)
  },[combinations])

  return (
    <div className="space-y-6">
      {/* Attribute selection */}
      <div className="bg-white p-6 border border-gray-200 rounded-xl shadow-sm">
        <h2 className="font-semibold text-gray-900 mb-4 text-lg">Select Attributes for Combinations</h2>
        <p className="text-sm text-gray-600 mb-4">
          Choose attributes to automatically generate all possible combinations
        </p>
        
        <div className="flex flex-wrap gap-3">
          {product.attributes?.map((attr: any) => (
            <button
              key={attr.attributeId}
              onClick={() => toggleAttribute(attr.attributeId)}
              className={`px-4 py-2.5 rounded-lg border-2 text-sm font-medium transition-all duration-200 ${
                selectedAttributes.includes(attr.attributeId)
                  ? "bg-blue-50 border-blue-500 text-blue-700 shadow-sm"
                  : "bg-white border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50"
              }`}
            >
              {attr.attributeName || "Untitled"}
              {attr.values?.length > 0 && (
                <span className="ml-2 text-xs opacity-70">
                  ({attr.values.length})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Selection summary */}
        {selectedAttributes.length > 0 && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>{combinations.length}</strong> combination{combinations.length !== 1 ? 's' : ''} generated from {selectedAttributes.length} selected attribute{selectedAttributes.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>

      {/* Combinations list - Row layout */}
      {combinations.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 text-lg">Generated Combinations</h3>
            <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              {combinations.length} total
            </span>
          </div>
          
          <div className="space-y-2">
            {combinations.map((comb, index) => {
              console.log("rendering combination",comb)
              const isExpanded = expandedCombinations.find(c=>c.id===comb.id)!==undefined;
              
              return (
                <div key={comb.id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                  {/* Collapsed header - always visible */}
                  <div 
                    className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => toggleCombination(comb.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded min-w-[60px] text-center">
                          #{index + 1}
                        </span>
                        
                        {/* Attribute values as separate elements */}
                        <div className="flex flex-wrap gap-2">
                          {comb.attributes.map((attr: MediaGroupCombinationAttributeCreate) => (
                            <div 
                              key={attr.attributeId}
                              className="flex items-center gap-2 bg-blue-50 text-blue-800 px-3 py-1.5 rounded-lg border border-blue-200"
                            >
                              <span className="text-sm font-semibold">{attr.attributeName}:</span>
                              <span className="text-sm">{attr.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Expand/collapse icon */}
                      <div className="flex items-center gap-2">
                        {comb.mediaIds && (
                          <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded border border-green-200">
                            Media Set
                          </span>
                        )}
                        <svg 
                          className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Expanded content - media selector */}
                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-gray-100 pt-4">
                      <div className="max-w-md">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Main Media
                        </label>                        
                        <MediaSelector
                          loading={false}
                          mediaList={media}
                          selectedIds={comb.mediaIds || []}
                          onChangeSelected={(ids: number[] ) =>
                            handleMediaChange(comb.id, ids || null)
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {selectedAttributes.length === 0 && combinations.length === 0 && (
        <div className="text-center py-12 bg-white border border-gray-200 rounded-xl">
          <div className="text-gray-400 mb-3">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Combinations Generated</h3>
          <p className="text-gray-600 max-w-md mx-auto">
            Select one or more attributes above to automatically generate all possible combinations.
          </p>
        </div>
      )}
    </div>
  );
};

// Main Component
const CreateUpdateProduct = ({ mode = 1 }: { mode?: number }) => {
  const { productId } = useParams<{ productId: string }>();
  const [selectedTab, setSelectedTab] = useState('one');
  
  const {
    product,
    setProduct,
    selectedCategories,
    categories,
    mediaList,
    loading,
    error,
    handleCategorySelect,
    submitProduct
  } = useProductForm(mode, productId);

  const handleTabChange = (event: React.SyntheticEvent, newValue: string) => {
    setSelectedTab(newValue);
  };

  const handleTagsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!product) return;
    
    const tags = e.target.value
      .split(/\s*,\s*/)
      .map(tag => tag.trim())
      .filter(tag => tag.length >= 3);

    setProduct({ ...product, tags });
  }, [product, setProduct]);

  const updateProductField = useCallback((field: string, value: any) => {
    setProduct(prev => prev ? { ...prev, [field]: value } : null);
  }, [setProduct]);

  // Debounced price validation
  const validatePrice = useMemo(
    () => debounce((price: number) => {
      if (price < 0) {
        console.warn('Price cannot be negative');
      }
    }, 300),
    []
  );

  useEffect(() => {
    return () => {
      validatePrice.cancel();
    };
  }, [validatePrice]);

  if (loading && !product) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-red-500">Failed to load product data</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <section className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-semibold mb-4">Basic Information</h3>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="product-name" className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name
                </label>
                <input
                  id="product-name"
                  value={product.productName}
                  onChange={(e) => updateProductField('productName', e.target.value)}
                  type="text"
                  placeholder="Enter product name"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="stock-quantity" className="block text-sm font-medium text-gray-700 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    id="stock-quantity"
                    value={product.stockQuantity}
                    onChange={(e) => updateProductField('stockQuantity', parseInt(e.target.value) || 0)}
                    type="number"
                    min="0"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="max-selling-quantity" className="block text-sm font-medium text-gray-700 mb-1">
                    Max Selling Quantity
                  </label>
                  <input
                    id="max-selling-quantity"
                    value={product.maxSellingQuantity || ''}
                    onChange={(e) => updateProductField('maxSellingQuantity', parseInt(e.target.value) || undefined)}
                    type="number"
                    min="1"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                    Price
                  </label>
                  <input
                    id="price"
                    value={product.price}
                    onChange={(e) => {
                      const price = parseFloat(e.target.value) || 0;
                      validatePrice(price);
                      updateProductField('price', price);
                    }}
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="discount-price" className="block text-sm font-medium text-gray-700 mb-1">
                    Discount Price
                  </label>
                  <input
                    id="discount-price"
                    value={product.discountPrice || ''}
                    onChange={(e) => updateProductField('discountPrice', parseFloat(e.target.value) || undefined)}
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="discount-end-time" className="block text-sm font-medium text-gray-700 mb-1">
                    Discount End
                  </label>
                  <input
                    id="discount-end-time"
                    value={product.discountEndTime || ''}
                    onChange={(e) => updateProductField('discountEndTime', e.target.value)}
                    type="datetime-local"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Descriptions */}
          <section className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-semibold mb-4">Descriptions</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Short Description
                </label>
                <Editor
                  value={product.shortDescription}
                  onTextChange={(e) => updateProductField('shortDescription', e.htmlValue || '')}
                  style={{ height: '200px' }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Long Description
                </label>
                <Editor
                  value={product.description}
                  onTextChange={(e) => updateProductField('description', e.htmlValue || '')}
                  style={{ height: '300px' }}
                />
              </div>
            </div>
          </section>

          {/* Attributes & Variations */}
          <section className="bg-white rounded-lg shadow">
            <Box sx={{ width: '100%' }}>
              <Tabs value={selectedTab} onChange={handleTabChange}>
                <Tab value="one" label="Attributes" />
                <Tab value="two" label="Variations" />
                <Tab value="three" label="Attributes Media" />
              </Tabs>
              
              <div className="p-6">
                {selectedTab === 'one' && (
                  <AttributesManager 
                    product={product} 
                    setProduct={setProduct}
                    media={mediaList}
                  />
                )}
                
                {selectedTab === 'two' && (
                  <VariationsManager 
                    product={product} 
                    setProduct={setProduct}
                    media={mediaList}
                  />
                )}
                
                <div className={selectedTab === 'three' ? 'block' : 'hidden'}>
                  <CombinationManager media={mediaList} product={product} setProduct={setProduct} ></CombinationManager>
                </div>
                
              </div>
            </Box>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Taxonomies */}
          <section className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-semibold mb-4">Taxonomies</h3>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="categories" className="block text-sm font-medium text-gray-700 mb-1">
                  Categories
                </label>
                <CategoryTreeSelect
                  categories={categories}
                  selectedCategories={selectedCategories}
                  //@ts-ignore
                  setSelectedCategories={handleCategorySelect}
                />
              </div>

              <div>
                <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">
                  Tags
                </label>
                <input
                  id="tags"
                  type="text"
                  placeholder="tag1, tag2, tag3"
                  defaultValue={product.tags?.join(', ') || ''}
                  onChange={handleTagsChange}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </section>

          {/* Media */}
          <section className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-semibold mb-4">Media</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Images
              </label>
              <MediaSelector
                mediaList={mediaList}
                loading={mediaList.length === 0}
                selectedIds={product.media?.map(m => m.mediaId) || []}
                mainId={product.media?.find(m => m.isMainMedia)?.mediaId || null}
                onChangeSelected={(ids) => {
                  const newMedia = ids.map(id => ({
                    mediaId: id,
                    isMainMedia: false
                  }));
                  
                  // Preserve main media if it exists in new selection
                  const currentMain = product.media?.find(m => m.isMainMedia);
                  if (currentMain && ids.includes(currentMain.mediaId)) {
                    const mainMedia = newMedia.find(m => m.mediaId === currentMain.mediaId);
                    if (mainMedia) mainMedia.isMainMedia = true;
                  } else if (newMedia.length > 0) {
                    newMedia[0].isMainMedia = true;
                  }
                  
                  updateProductField('media', newMedia);
                }}
                onChangeMain={(id) => {
                  updateProductField('media', 
                    product.media?.map(m => ({
                      ...m,
                      isMainMedia: m.mediaId === id
                    })) || []
                  );
                }}
              />
            </div>
          </section>

          {/* Badges */}
          <section className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-semibold mb-4">Badges</h3>
            <BadgesManager product={product} setProduct={setProduct} />
          </section>

          {/* Save Button */}
          <button
            onClick={submitProduct}
            disabled={loading}
            className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            }`}
          >
            {loading ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateUpdateProduct;