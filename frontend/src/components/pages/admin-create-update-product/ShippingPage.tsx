import { useEffect, useState,useCallback } from "react";

import { TreeSelect } from 'primereact/treeselect';
// import { NodeService } from './service/NodeService';
import { TreeNode } from "primereact/treenode";
import InputLabel from "@mui/material/InputLabel";
import FormControl from "@mui/material/FormControl";
// import "../../../style/ShippingPageAdmin.css";
import Select from '@mui/material/Select';
import { Tabs, Tab, Box } from '@mui/material';


import {getShippingMethods,getStatesByCountry,getHiarechy,getShippingRules,updateShippingRule as apiUpdateShippingRule,updateShippingMethod as apiUpdateShippingMethod,createShippingMethod as apiCreateShippingMethod,createShippingRule as apiCreateShippingRule, deleteShippingRule, deleteShippingMethod, getFedexSettings, updateFedexSettings} from "../../../api"
import { generateRandomId, getById } from "../../../utils";



import { Country, FedExServiceType, FedexSettings, State } from "../../../types";
import { Autocomplete, TextField } from "@mui/material"
import { useNotification } from "../../../hooks/useNotification";

interface ShippingMethod{
  id:string,
  name:string,
  basePrice:number,
  type:"Pickup"|"Standard"|"Express"
  estimatedDays:string
  enabled:boolean
}
interface ShippingRule{
  id:string,
  methodId:string,
  shippingMethodName:string
  countyIds:number[] | number
  statesIds:number[] | number
  priceOveride:number,
  enabled:boolean
  level:"state" | "country"
  selectedRegionCountriesKeys:any
  stateLevelCountryKey:string //county key when the level is state level
  stateLevelSelectedStateKeys:any
  statesOptions?: TreeNode[]; // cached states for TreeSelect

}
export interface RegionCountries {
  id:number,
  name:string
  countries: Country[]
}

const FlatRateShipping: React.FC = () => {
   const [regionCountries, setRegionCountries] = useState<RegionCountries[]>([]);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [shippingRules, setShippingRules] = useState<ShippingRule[]>([]);
  const [deletedShippingRulesIds, setDeletedShippingRulesIds] = useState<string[]>([]);
  const [deletedShippingMethodsIds, setDeletedShippingMethodsIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<'methods' | 'rules'>('methods');

  // FIXED: Use proper ID generation
  const generateRandomId = () => `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // FIXED: Better helper function with proper typing
  const getById = <T extends { id: string }>(items: T[], id: string): T | undefined => {
    return items.find(item => item.id === id);
  };



  // FIXED: Proper data loading sequence
  const loadInitialData = async () => {    
    try {
      setLoading(true);
      
      // Load all data in proper sequence
      const [hierarchyData, methodsData] = await Promise.all([
        getHiarechy(),
        getShippingMethods()
      ]);

      setRegionCountries(hierarchyData);
      
      setShippingMethods(methodsData);
      
      
    } catch (error) {
      console.error('Failed to load initial data:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(()=>{
    loadShippingRules(regionCountries,shippingMethods)
  },[
    regionCountries
  ])
  // FIXED: Separate rules loading with explicit dependencies

  // FIXED: Proper event handlers with stable updates
  const handleShippingMethodSelect = (shippingRuleId: string, methodId: string) => {
    setShippingRules(prev => prev.map(rule => {
      if (rule.id === shippingRuleId) {
        const method = getById(shippingMethods, methodId);
        return {
          ...rule,
          methodId,
          shippingMethodName: method?.name || rule.shippingMethodName,
          // FIXED: Update price override when method changes
          priceOveride: method?.basePrice || rule.priceOveride
        };
      }
      return rule;
    }));
  };

  const handlePricingChange = (shippingRuleId: string, newPrice: number) => {
    setShippingRules(prev => prev.map(rule => 
      rule.id === shippingRuleId ? { ...rule, priceOveride: newPrice } : rule
    ));
  };
  const handleEstimatedDaysChange = (methodId: string, value: string) => {
    setShippingMethods(prev => prev.map(method =>
    method.id === methodId ? { ...method, estimatedDays: value } : method
  ));
  };

  const handleShippingLevelChange = (shippingRuleId: string, level: "country" | "state") => {
    setShippingRules(prev => prev.map(rule => {
      if (rule.id === shippingRuleId) {
        const update: Partial<ShippingRule> = {
          level,
          ...(level === "country" ? {
            statesIds: [],
            stateLevelSelectedStateKeys: {},
            stateLevelCountryKey: "",
          } : {})
        };
        return { ...rule, ...update };
      }
      return rule;
    }));
  };



  const handleCountrySingularSelect = async (shippingRuleId: string, countryId: number) => {
    if (!countryId) return;
    const region = regionCountries.find(r => 
      r.countries.some(c => c.id === countryId)
    );
    const country = region?.countries.find(c => c.id === countryId);
    if(!region || !country) return;
  

    // FIXED: Immediate update with loading states
    setShippingRules(prev => prev.map(rule => {
      if (rule.id === shippingRuleId) {
        return {
          ...rule,
          countyIds: [countryId],
          stateLevelCountryKey: "", 
          statesIds: [],
          stateLevelSelectedStateKeys: {},

          statesOptions: [] // Clear while loading
        };
      }
      return rule;
    }));

    // Load states async
    try {
      const states = await getStatesByCountry(countryId);
      
      setShippingRules(prev => prev.map(rule => {
        if (rule.id === shippingRuleId) {
          return {
            ...rule,
            statesOptions: [{
              id: countryId.toString(),
              key: country.name,
              label: country.name,
              children: states.map(state => ({
                id: state.id.toString(),
                label: state.name,
                key: `${country.name}-_-${state.name}-_-${state.id}`,
              })),
            }]
          };
        }
        return rule;
      }));
    } catch (error) {
      console.error('Error loading states:', error);
    }
  };

  
  // FIXED: Better delete handling
  const handleDeleteRule = (shippingRuleId: string) => {
    if (!shippingRuleId.startsWith("temp-")) {
      setDeletedShippingRulesIds(prev => [...prev, shippingRuleId]);
    }
    setShippingRules(prev => prev.filter(rule => rule.id !== shippingRuleId));
  };

  const handleToggleRuleEnabled = (shippingRuleId: string) => {
    setShippingRules(prev => prev.map(rule => 
      rule.id === shippingRuleId ? { ...rule, enabled: !rule.enabled } : rule
    ));
  };

  // FIXED: Create new rule with proper defaults
  const createNewRule = () => {
    if (shippingMethods.length === 0) return;

    const defaultMethod = shippingMethods[0];
    const newRule: ShippingRule = {
      id: generateRandomId(),
      countyIds: [],
      enabled: true,
      level: "country",
      statesIds: [],
      stateLevelSelectedStateKeys: {},
      selectedRegionCountriesKeys: {},
      priceOveride: defaultMethod.basePrice,
      shippingMethodName: defaultMethod.name,
      methodId: defaultMethod.id,
      stateLevelCountryKey: "",
      statesOptions: [],
    };

    setShippingRules(prev => [...prev, newRule]);
  };

  // FIXED: Shipping methods with proper updates
  const addMethod = () => {
    const newMethod: ShippingMethod = {
      id: generateRandomId(),
      name: `New Method ${shippingMethods.length + 1}`,
      type: "Standard",
      basePrice: 0,
      estimatedDays: "3-5 days",
      enabled: true,
    };
    setShippingMethods(prev => [...prev, newMethod]);
  };

  const updateMethod = (id: string, key: keyof ShippingMethod, value: any) => {
  setShippingMethods(prev => prev.map(method => {
    if (method.id === id) {
      // FIXED: Handle different input types properly
      if (key === 'basePrice') {
        return { ...method, [key]: parseFloat(value) || 0 };
      } else if (key === 'enabled') {
        return { ...method, [key]: Boolean(value) };
      } else {
        // For string values like name, type, estimatedDays
        return { ...method, [key]: String(value) };
      }
    }
    return method;
  }));
};
  const toggleMethodEnabled = (id: string) => {
    setShippingMethods(prev => prev.map(method =>
      method.id === id ? { ...method, enabled: !method.enabled } : method
    ));
  };

  const deleteMethod = (id: string) => {
    if (!id.startsWith("temp-")) {
      setDeletedShippingMethodsIds(prev => [...prev, id]);
    }
    // Remove method and associated rules
    setShippingMethods(prev => prev.filter(method => method.id !== id));
    setShippingRules(prev => prev.filter(rule => rule.methodId !== id));
  };

  // FIXED: Save functionality with proper data separation
  const saveAll = async () => {
    setSaving(true);
    
    try {
      // Separate new and existing methods/rules
      const newMethods = shippingMethods.filter(method => method.id.startsWith("temp-"));
      const updatedMethods = shippingMethods.filter(method => !method.id.startsWith("temp-"));
      const newRules = shippingRules.filter(rule => rule.id.startsWith("temp-"));
      const updatedRules = shippingRules.filter(rule => !rule.id.startsWith("temp-"));


      // Validate before saving
      const methodNames = shippingMethods.map(m => m.name.trim());
      const uniqueMethodNames = new Set(methodNames);
      console.log("all shipping rules",shippingRules)
      if (uniqueMethodNames.size !== methodNames.length) {
        alert("Method names must be unique!");
        return;
      }

      if (shippingMethods.some(m => !m.name.trim())) {
        alert("All methods must have a name!");
        return;
      }

      // Save methods first (rules depend on methods)
      const methodIdMap = new Map<string, string>(); // tempId -> realId mapping

      for (const method of newMethods) {
        const result = await apiCreateShippingMethod({
          name: method.name,
          type: method.type,
          basePrice: method.basePrice,
          estimatedDays: method.estimatedDays,
          enabled: method.enabled,
        });
        methodIdMap.set(method.id, result.id); // Store mapping
      }
      
      for (const method of updatedMethods) {
        if (!method || !method.id){          
          
        }
        else {
          
          const body = {
            name: method.name,
            type: method.type,
            basePrice: method.basePrice,
            estimatedDays: method.estimatedDays,
            enabled: method.enabled,
          }
          
          await apiUpdateShippingMethod(
          method.id, body);
      }
      }

      // Update rule methodIds with real IDs
      const updatedRulesWithRealIds = updatedRules.map(rule => {
        if (rule.methodId.startsWith("temp-")) {
          const realMethodId = methodIdMap.get(rule.methodId);
          if (realMethodId) {
            const method = shippingMethods.find(m => m.id === realMethodId);
            return {
              ...rule,
              methodId: realMethodId,
              shippingMethodName: method?.name || rule.shippingMethodName
            };
          }
        }
        return rule;
      });

      // Save rules
      for (const rule of newRules) {
        let methodId = rule.methodId;
        if (methodId.startsWith("temp-")) {
          methodId = methodIdMap.get(methodId) || methodId;
        }

        const validCountryIds = typeof rule.countyIds==="number"? [rule.countyIds]:rule.countyIds.filter(id => id > 0);
        if (validCountryIds.length === 0) continue;

        const method = shippingMethods.find(m => m.id === methodId || m.id === methodIdMap.get(rule.methodId));
        await apiCreateShippingRule({
          areaLevel: rule.level,
          countryIds: validCountryIds,
          statesIds: typeof rule.statesIds === "number"? [rule.statesIds] : rule.statesIds,
          price: rule.priceOveride,
          enabled: rule.enabled,
          shippingMethodName: method?.name || "Unknown",
        });
      }

      for (const rule of updatedRulesWithRealIds) {
        console.log("updating this rule now", rule)
        const validCountryIds = typeof rule.countyIds==="number"? [rule.countyIds]:rule.countyIds.filter(id => id > 0);
        if (validCountryIds.length === 0) continue;

        await apiUpdateShippingRule(rule.id, {
          areaLevel: rule.level,
          countryIds: validCountryIds,
          statesIds: typeof rule.statesIds === "number"? [rule.statesIds] : rule.statesIds,
          price: rule.priceOveride,
          enabled: rule.enabled,
        });
      }

      // Handle deletions
      for (const id of deletedShippingMethodsIds) {
        await deleteShippingMethod(id);
      }

      for (const id of deletedShippingRulesIds) {
        await deleteShippingRule(id);
      }

      // Reload fresh data
      await loadInitialData();
      setDeletedShippingMethodsIds([]);
      setDeletedShippingRulesIds([]);
      
      
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert("Failed to save settings. something went wrong");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);
  

  // FIXED: Improved country key generation
const getCountryKeyByCountryId = useCallback((countryId: number): string => {
  for (const region of regionCountries) {
    const country = region.countries.find(c => c.id === countryId);
    if (country) {
      // FIXED: Use consistent key format with ID for better matching
      return `${region.id}-_-${region.name}-_-${country.id}-_-${country.name}`;
    }
  }
  console.warn(`No country found with id: ${countryId}`);
  return "";
}, [regionCountries]);

// FIXED: Improved country finding with ID matching
const findCountryByCountryKey = useCallback((countryKey: string): Country | null => {
  if (!countryKey || !countryKey.includes("-_-")) return null;
  
  const parts = countryKey.split("-_-");
  if (parts.length < 4) return null;
  
  const countryId = parseInt(parts[2], 10);
  const region = regionCountries.find(r => r.id.toString() === parts[0]);
  if (!region) return null;

  const country = region.countries.find(c => c.id === countryId);
  return country || null;
}, [regionCountries]);

// FIXED: Improved region countries nodes building
const buildRegionCountriesNodes = useCallback((): TreeNode[] => {
  return regionCountries.map(region => ({
    id: region.id.toString(),
    key: region.id.toString(), // FIXED: Use ID as key for consistency
    label: region.name,
    children: region.countries.map(country => ({
      id: country.id.toString(),
      // FIXED: Consistent key format with IDs
      key: `${region.id}-_-${region.name}-_-${country.id}-_-${country.name}`,
      label: country.name,
    })),
  }));
}, [regionCountries]);

// FIXED: Completely rewritten shipping rules loading with proper multiselect mapping
const loadShippingRules = async (regions: RegionCountries[], methods: ShippingMethod[]) => {
  try {
    const dbRules = await getShippingRules();
    console.log("found shipping rules",dbRules)
    
    
    const rulesPromises = dbRules.map(async (dbRule) => {
      // FIXED: Find shipping method properly
      const shippingMethod = methods.find(method => 
        method.id === dbRule.method_id.toString()
      );
      
      if (!shippingMethod) {
        console.warn(`Shipping method not found for rule ${dbRule.rule_id}`);
        return null;
      }

      // FIXED: Build selectedRegionCountriesKeys with proper structure
      const selectedRegionCountriesKeys: Record<string, { checked: boolean; partialChecked: boolean }> = {};
      const regionMap = new Map<string, number[]>();

      // Group country IDs by region
       if (!dbRule ) {      
        return null;
      }
      dbRule.country_ids =typeof dbRule.country_ids === "number" ? [dbRule.country_ids] : dbRule.country_ids || [];

      dbRule.country_ids.forEach(countryId => {
        const countryKey = getCountryKeyByCountryId(countryId);
        if (countryKey) {
          const regionId = countryKey.split("-_-")[0];
          if (!regionMap.has(regionId)) {
            regionMap.set(regionId, []);
          }
          regionMap.get(regionId)!.push(countryId);
        }
      });

      // Build the keys object for TreeSelect
      regionMap.forEach((countryIds, regionId) => {
        const region = regions.find(r => r.id.toString() === regionId);
        if (region) {
          // Check if all countries in region are selected
          const allCountryIdsInRegion = region.countries.map(c => c.id);
          const allSelected = countryIds.length === allCountryIdsInRegion.length;
          
          if (allSelected) {
            // Select the entire region
            selectedRegionCountriesKeys[regionId] = { checked: true, partialChecked: false };
          } else {
            // Partial selection for region
            selectedRegionCountriesKeys[regionId] = { checked: false, partialChecked: true };
            // Select individual countries
            countryIds.forEach(countryId => {
              const countryKey = getCountryKeyByCountryId(countryId);
              if (countryKey) {
                selectedRegionCountriesKeys[countryKey] = { checked: true, partialChecked: false };
              }
            });
          }
        }
      });

      const rule: ShippingRule = {
        id: dbRule.rule_id.toString(),
        countyIds: dbRule.country_ids || [],
        priceOveride: dbRule.price || 0,
        methodId: dbRule.method_id.toString(),
        level: dbRule.area_level || "country",
        statesIds: dbRule.state_ids || [],
        enabled: dbRule.enabled !== false,
        stateLevelCountryKey: dbRule.area_level === "state" && dbRule.country_ids && dbRule.country_ids.length > 0 
          ? getCountryKeyByCountryId(dbRule.country_ids[0]) 
          : "",
        shippingMethodName: shippingMethod.name,
        selectedRegionCountriesKeys,
        statesOptions: [],
        stateLevelSelectedStateKeys: {},
      };

      // FIXED: Improved state-level rule handling

      if (dbRule.area_level === "state" && dbRule.country_ids && dbRule.country_ids.length > 0) {
        try {
          const countryId = dbRule.country_ids[0];
          const states = await getStatesByCountry(countryId);
          const country = findCountryByCountryKey(rule.stateLevelCountryKey);
          
          if (country && states.length > 0) {
            const stateLevelSelectedStateKeys: Record<string, { checked: boolean; partialChecked: boolean }> = {};
            
            // Build state selection keys
            dbRule.state_ids.forEach(stateId => {
              const state = states.find(s => s.id === stateId);
              if (state) {
                // const stateKey = `${country.id}-_-${state.id}-_-${state.name}`;
                const stateKey = `${country.id}-_-${state.id}-_-${state.name}`;
                stateLevelSelectedStateKeys[stateKey] = { checked: true, partialChecked: false };
                
              }
              
            });

            rule.statesOptions = [{
              id: country.id.toString(),
              key: country.id.toString(),
              label: country.name,
              children: states.map(state => ({
                id: state.id.toString(),
                label: state.name,
                key: `${country.id}-_-${state.id}-_-${state.name}`,
              })),
            }];
            rule.stateLevelSelectedStateKeys = stateLevelSelectedStateKeys;
          }
        } catch (error) {
          console.error('Error loading states for rule:', error);
        }
      }

      return rule;
    });

    const rules = await Promise.all(rulesPromises);
    setShippingRules(rules.filter((rule): rule is ShippingRule => rule !== null));
  } catch (error) {
    console.error('Failed to load shipping rules:', error);
  }
};

// FIXED: Improved country multi-select handler
const handleCountryMultiSelect = (shippingRuleId: string, selectedNodeKeys: any) => {
  setShippingRules(prev => prev.map(rule => {
    if (rule.id === shippingRuleId) {
      const keys = Object.keys(selectedNodeKeys);
      const countryIds: number[] = [];
      const newSelectedKeys: typeof selectedNodeKeys = {};

      // Process the selection
      keys.forEach(key => {
        const selection = selectedNodeKeys[key];
        if (selection.checked || selection.partialChecked) {
          newSelectedKeys[key] = { ...selection };
          
          // If it's a country key (has 4 parts), add to countryIds
          if (key.split("-_-").length === 4) {
            const country = findCountryByCountryKey(key);
            if (country && !countryIds.includes(country.id)) {
              countryIds.push(country.id);
            }
          }
        }
      });

      return {
        ...rule,
        selectedRegionCountriesKeys: newSelectedKeys,
        countyIds: countryIds
      };
    }
    return rule;
  }));
};

// FIXED: Improved state multi-select handler
const handleStateMultiSelect = (shippingRuleId: string, selectedNodeKeys: any) => {
  setShippingRules(prev => prev.map(rule => {
    if (rule.id === shippingRuleId) {
      const keys = Object.keys(selectedNodeKeys);
      const stateIds: number[] = [];
      const newSelectedKeys: typeof selectedNodeKeys = {};

      keys.forEach(key => {
        const selection = selectedNodeKeys[key];
        if (selection.checked) {
          newSelectedKeys[key] = { ...selection };
          
          // Extract state ID from key format: countryId-stateId-stateName
          const parts = key.split("-_-");
          if (parts.length === 3) {
            const stateId = parseInt(parts[1], 10);
            if (!isNaN(stateId) && !stateIds.includes(stateId)) {
              stateIds.push(stateId);
            }
          }
        }
      });

      return {
        ...rule,
        stateLevelSelectedStateKeys: newSelectedKeys,
        statesIds: stateIds
      };
    }
    return rule;
  }));
};
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Shipping Configuration</h1>
          <p className="text-lg text-gray-600">Manage your shipping methods and delivery rules</p>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-8">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveSection('methods')}
              className={`flex-1 py-4 px-6 text-lg font-medium transition-all duration-200 ${
                activeSection === 'methods'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              📦 Shipping Methods
            </button>
            <button
              onClick={() => setActiveSection('rules')}
              className={`flex-1 py-4 px-6 text-lg font-medium transition-all duration-200 ${
                activeSection === 'rules'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              🚚 Shipping Rules
            </button>
          </div>

          {/* Content Area */}
          <div className="p-6">
            {/* Shipping Methods Section */}
            {activeSection === 'methods' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-gray-900">Shipping Methods</h2>
                  <button
                    onClick={addMethod}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    + Add New Method
                  </button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  {shippingMethods.map((method) => (
                    <div key={method.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                      <div className="flex justify-between items-start mb-4">
                        <input
                          value={method.name}
                          onChange={(e) => updateMethod(method.id, "name", e.target.value)}
                          className="text-xl font-semibold text-gray-900 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none"
                          placeholder="Method Name"
                        />
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          method.type === 'Express' ? 'bg-red-100 text-red-800' :
                          method.type === 'Pickup' ? 'bg-green-100 text-green-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {method.type}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">Base Price:</span>
                          <input
                            type="number"
                            value={method.basePrice}
                            onChange={(e) => updateMethod(method.id, "basePrice", parseFloat(e.target.value) || 0)}
                            className="w-20 text-right font-semibold text-lg border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">Delivery Time:</span>
                          <input
                            value={method.estimatedDays}
                            onChange={(e) => handleEstimatedDaysChange(method.id,e.target.value)}
                            className="w-32 text-right font-medium border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none"
                            placeholder="e.g., 3-5 days"
                          />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">Status:</span>
                          <span className={`font-medium ${method.enabled ? 'text-green-600' : 'text-red-600'}`}>
                            {method.enabled ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>

                      <div className="flex space-x-3 mt-6 pt-4 border-t border-gray-100">
                        <button
                          onClick={() => toggleMethodEnabled(method.id)}
                          className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors duration-200 ${
                            method.enabled
                              ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                              : 'bg-green-100 text-green-700 hover:bg-green-200'
                          }`}
                        >
                          {method.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => deleteMethod(method.id)}
                          className="flex-1 py-2 px-4 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200 transition-colors duration-200"
                        >
                          Delete
                        </button>
                      </div>

                      {/* Validation errors */}
                      <div className="mt-2 text-sm text-red-600">
                        {shippingMethods.filter((sm) => sm.name === method.name).length > 1 && (
                          <p>Method name must be unique</p>
                        )}
                        {method.name?.trim().length === 0 && (
                          <p>Method name can't be empty</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {shippingMethods.length === 0 && (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">📦</div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No shipping methods yet</h3>
                    <p className="text-gray-600 mb-4">Create your first shipping method to get started</p>
                    <button
                      onClick={addMethod}
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-200"
                    >
                      Create First Method
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Shipping Rules Section */}
            {activeSection === 'rules' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-gray-900">Shipping Rules</h2>
                  <button
                    onClick={createNewRule}
                    disabled={shippingMethods.length === 0}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    + Create New Rule
                  </button>
                </div>

                <div className="space-y-6">
                  {shippingRules.map((rule) => {
                    
                    return (
                      <div key={rule.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">{rule.shippingMethodName || 'Unknown Method'} Rule</h3>
                            <p className="text-gray-600">Configure delivery settings for specific regions</p>
                          </div>
                          <div className="flex items-center space-x-4">
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={rule.enabled}
                                onChange={() => handleToggleRuleEnabled(rule.id)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span className="ml-2 text-sm text-gray-700">Enabled</span>
                            </label>
                            <button
                              onClick={() => handleDeleteRule(rule.id)}
                              className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors duration-200"
                            >
                              Delete Rule
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Left Column - Basic Settings */}
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Shipping Method
                              </label>
                              <select
                                value={rule.methodId}
                                onChange={(e) => handleShippingMethodSelect(rule.id, e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                              >
                                {shippingMethods.map((method) => (
                                  <option key={method.id} value={method.id}>
                                    {method.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Price Override ($)
                              </label>
                              <input
                                type="number"
                                value={rule.priceOveride}
                                onChange={(e) => handlePricingChange(rule.id, parseFloat(e.target.value) || 0)}
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Area Level
                              </label>
                              <select
                                value={rule.level}
                                onChange={(e) => handleShippingLevelChange(rule.id, e.target.value as "country" | "state")}
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                              >
                                <option value="country">Country Level</option>
                                <option value="state">State Level</option>
                              </select>
                            </div>
                          </div>

                          {/* Right Column - Region Settings */}
                          <div className="space-y-4">
                             {rule.level === "country" ? (
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Select Countries
                                </label>
                                <TreeSelect
                                  style={{ width: '100%' }}
                                  value={rule.selectedRegionCountriesKeys}
                                  onChange={(e) => handleCountryMultiSelect(rule.id, e.value)}
                                  selectionMode="checkbox"
                                  options={buildRegionCountriesNodes()} // FIXED: Call the function
                                />
                              </div>
                            )  : (
                              <>
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Select Country
                                  </label>
                                  <select
                                    value={typeof rule.countyIds === "number"? rule.countyIds :rule.countyIds[0]}
                                    onChange={(e) => {
                                      
                                      handleCountrySingularSelect(rule.id, Number(e.target.value));
                                    }}
                                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                                  >
                                    <option value="">Select a country</option>
                                    {regionCountries.map((region) => (
                                      <optgroup key={region.id} label={region.name}>
                                        {region.countries.map((country) => (
                                          <option 
                                            key={country.id} 
                                            // value={`${region.name}-_-${country.name}-_-${country.id}`}
                                            value={country.id}
                                          >
                                            {country.name}
                                          </option>
                                        ))}
                                      </optgroup>
                                    ))}
                                  </select>
                                </div>
                                {/* @ts-ignore */}
                                {rule.level === "state" && typeof rule.countyIds === "number" ? rule.countyIds : rule.countyIds.length === 1 ? (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                      Select States
                                    </label>
                                    <TreeSelect
                                      style={{ width: '100%' }}
                                      value={rule.stateLevelSelectedStateKeys}
                                      onChange={(e) => handleStateMultiSelect(rule.id, e.value)}
                                      selectionMode="checkbox"
                                      options={rule.statesOptions}
                                      disabled={rule?.statesOptions?.length === 0}
                                    />
                                    {rule?.statesOptions?.length === 0 && (
                                      <p className="text-sm text-gray-500 mt-1">Select a country first to load states</p>
                                    )}
                                  </div>
                                ):<div>No country is selected !</div>}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {shippingRules.length === 0 && (
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                    <div className="text-6xl mb-4">🚚</div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No shipping rules yet</h3>
                    <p className="text-gray-600 mb-4">Create your first shipping rule to customize delivery options</p>
                    <button
                      onClick={createNewRule}
                      disabled={shippingMethods.length === 0}
                      className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors duration-200"
                    >
                      Create First Rule
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
        <div className="bg-white rounded-xl shadow-sm p-6 mt-8">
          <button onClick={()=>{console.log("useState shipping rules",shippingRules)}}>log states</button>
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
            <div>
              <h3 className="font-semibold text-gray-900">Ready to save changes?</h3>
              <p className="text-gray-600">Review your configuration before saving</p>
            </div>
            <button
              onClick={saveAll}
              disabled={saving}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {saving ? (
                <span className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </span>
              ) : (
                'Save All Changes'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// import { useState, useEffect } from 'react'
// import { FedexSettings, Country, State, FedExServiceType } from './types'
// import { getFedexSettings, updateFedexSettings, getHiarechy, getStatesByCountry } from './api'
// import { useNotification } from './notificationContext'

const DEMO_MODE = true;

const FedexShipping = () => {
  const [settings, setSettings] = useState<FedexSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [countries, setCountries] = useState<Country[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const { addNotification } = useNotification();

  // ── Guard: in demo mode, block any mutation ───────────────────────────
  const mutate = (fn: () => void) => {
    if (DEMO_MODE) {
      addNotification(
        "info",
        "Demo Mode",
        "This configuration is read-only in demo mode."
      );
      return;
    }
    fn();
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [settingsData, hierarchyData] = await Promise.all([
          getFedexSettings(),
          getHiarechy(),
        ]);

        setSettings(settingsData);
        const countriesList = hierarchyData.flatMap((r) => r.countries);
        setCountries(countriesList);

        if (!settingsData?.shipper_address?.country) return;

        const selectedCountry = countriesList.find(
          (c) => c.iso2 === settingsData.shipper_address.country
        );
        if (!selectedCountry) return;

        const statesData = await getStatesByCountry(selectedCountry.id);
        setStates(statesData);
      } catch (error) {
        console.error("Error fetching FedEx settings:", error);
        setSettings({
          enabled: false,
          display_rates: false,
          pricing_mode: "DROPOFF_AT_FEDEX_LOCATION",
          rate_type: "LIST",
          default_packaging: {
            weight_unit: "KG",
            dimensions_units: "IN",
            weight: 0,
            height: 0,
            length: 0,
            width: 0,
          },
          shipper_address: {
            name: "",
            company: "",
            phone: "",
            country: "",
            state: "",
            city: "",
            zip: "",
            street1: "",
            street2: "",
          },
          credentials: {
            account_number: "",
            api_key: "",
            api_secret: "",
            api_url: "",
          },
          allowed_services: [],
        });
        addNotification(
          "error",
          "Configuration Error",
          "Failed to load FedEx settings"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleChange = (field: string, value: any) => {
    mutate(() => {
      if (!settings) return;
      setSettings({ ...settings, [field]: value });
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    });
  };

  const handleNestedChange = (
    parent: keyof FedexSettings,
    field: string,
    value: any
  ) => {
    mutate(() => {
      if (!settings) return;
      setSettings({
        ...settings,
        [parent]: {
          ...(settings[parent] && typeof settings[parent] === "object"
            ? (settings[parent] as Record<string, any>)
            : {}),
          [field]: value,
        },
      });
      const newErrors = { ...errors };
      delete newErrors[`${parent}.${field}`];
      setErrors(newErrors);
    });
  };

  const validate = (): boolean => {
    if (!settings) return false;
    const newErrors: Record<string, string> = {};

    Object.entries(settings.credentials).forEach(([key, value]) => {
      if (!value?.toString().trim()) {
        newErrors[`credentials.${key}`] = `${key.replace("_", " ")} is required`;
      }
    });

    const requiredAddressFields = [
      "name",
      "company",
      "phone",
      "country",
      "state",
      "city",
      "zip",
      "street1",
    ];
    requiredAddressFields.forEach((field) => {
      if (
        !settings.shipper_address[
          field as keyof typeof settings.shipper_address
        ]
          ?.toString()
          .trim()
      ) {
        newErrors[`shipper_address.${field}`] = `${field.replace(
          "_",
          " "
        )} is required`;
      }
    });

    const packagingFields = ["weight", "height", "length", "width"];
    packagingFields.forEach((field) => {
      const value = (settings.default_packaging as any)[field];
      if (value === undefined || value === null || value < 0) {
        newErrors[`default_packaging.${field}`] =
          `${field} must be a positive number`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCountryChange = async (newCountryIso2: string) => {
    if (DEMO_MODE) {
      mutate(() => {});
      return;
    }
    if (!settings) return;

    setSettings({
      ...settings,
      shipper_address: {
        ...settings.shipper_address,
        country: newCountryIso2,
        state: "",
      },
    });

    try {
      const selectedCountry = countries.find((c) => c.iso2 === newCountryIso2);
      if (selectedCountry) {
        const statesData = await getStatesByCountry(selectedCountry.id);
        setStates(statesData);
      }
    } catch (error) {
      console.error("Error fetching states:", error);
      addNotification(
        "error",
        "Data Error",
        "Failed to load states for selected country"
      );
    }
  };

  const handleSave = async () => {
    if (DEMO_MODE) {
      mutate(() => {});
      return;
    }
    if (!settings) return;
    if (!validate()) {
      addNotification(
        "warning",
        "Validation Error",
        "Please fix the errors before saving"
      );
      return;
    }

    setSaving(true);
    try {
      await updateFedexSettings(settings);
      addNotification(
        "success",
        "Settings Saved",
        "FedEx configuration updated successfully"
      );
    } catch (error) {
      console.error("Error saving FedEx settings:", error);
      addNotification(
        "error",
        "Save Error",
        "Failed to save FedEx settings. Please check your credentials."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">
          Failed to load FedEx configuration. Please refresh the page.
        </p>
      </div>
    );
  }

  // ── Shared class helpers so disabled styling is consistent ─────────────
  const inputCls = (errKey?: string) =>
    `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
      errKey && errors[errKey] ? "border-red-500" : "border-gray-300"
    } ${DEMO_MODE ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`;

  const selectCls = (errKey?: string) =>
    `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
      errKey && errors[errKey] ? "border-red-500" : "border-gray-300"
    } ${DEMO_MODE ? "bg-gray-100 text-gray-600 cursor-not-allowed" : ""}`;

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white border border-gray-200 rounded-xl shadow-sm">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          FedEx Shipping Configuration
        </h2>
        <p className="text-gray-600 mt-2">
          Configure your FedEx shipping settings and API credentials
        </p>
      </div>

      {/* Demo-mode banner */}
      {DEMO_MODE && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <svg
            className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-amber-800">
              Demo Mode — Read Only
            </p>
            <p className="text-sm text-amber-700">
              You're viewing this configuration in demo mode. Fields cannot be
              edited and settings cannot be saved.
            </p>
          </div>
        </div>
      )}

      {/* General Settings */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          General Settings
        </h3>

        <div className="space-y-4">
          <label
            className={`flex items-center space-x-3 ${
              DEMO_MODE ? "cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            <input
              type="checkbox"
              checked={settings.enabled}
              disabled={DEMO_MODE}
              onChange={(e) => handleChange("enabled", e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <span className="text-gray-700 font-medium">
              Enable FedEx Shipping
            </span>
          </label>

          <label
            className={`flex items-center space-x-3 ${
              DEMO_MODE ? "cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            <input
              type="checkbox"
              checked={settings.display_rates}
              disabled={DEMO_MODE}
              onChange={(e) => handleChange("display_rates", e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <span className="text-gray-700 font-medium">
              Display shipping rates to buyers
            </span>
          </label>
        </div>
      </div>

      {/* Pricing Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label
            htmlFor="pricing_mode"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Pricing Mode
          </label>
          <select
            id="pricing_mode"
            className={selectCls()}
            value={settings.pricing_mode}
            disabled={DEMO_MODE}
            onChange={(e) => handleChange("pricing_mode", e.target.value)}
          >
            <option value="USE_SCHEDULED_PICKUP">Use Scheduled Pickup</option>
            <option value="DROPOFF_AT_FEDEX_LOCATION">
              Dropoff at FedEx Location
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="rate_type"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Rate Type
          </label>
          <select
            id="rate_type"
            className={selectCls()}
            value={settings.rate_type}
            disabled={DEMO_MODE}
            onChange={(e) => handleChange("rate_type", e.target.value)}
          >
            <option value="ACCOUNT">Account</option>
            <option value="LIST">List</option>
            <option value="RETAIL">Retail</option>
            <option value="PREFERRED">Preferred</option>
            <option value="PAYOR_ACCOUNT">Payor Account</option>
            <option value="PAYOR_LIST">Payor List</option>
            <option value="PAYOR_RETAIL">Payor Retail</option>
            <option value="ONE_RATE">One Rate</option>
          </select>
        </div>
      </div>

      {/* Default Packaging */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Default Packaging
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dimension Unit
            </label>
            <select
              value={settings.default_packaging.dimensions_units}
              disabled={DEMO_MODE}
              onChange={(e) =>
                mutate(() =>
                  setSettings({
                    ...settings,
                    default_packaging: {
                      ...settings.default_packaging,
                      dimensions_units: e.target.value as "cm" | "in",
                    },
                  })
                )
              }
              className={selectCls()}
            >
              <option value="cm">Centimeters (cm)</option>
              <option value="in">Inches (in)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Weight Unit
            </label>
            <select
              value={settings.default_packaging.weight_unit}
              disabled={DEMO_MODE}
              onChange={(e) =>
                mutate(() =>
                  setSettings({
                    ...settings,
                    default_packaging: {
                      ...settings.default_packaging,
                      weight_unit: e.target.value as "kg" | "lb",
                    },
                  })
                )
              }
              className={selectCls()}
            >
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {["weight", "height", "length", "width"].map((field) => (
            <div key={field}>
              <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                {field}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                disabled={DEMO_MODE}
                className={inputCls(`default_packaging.${field}`)}
                value={(settings.default_packaging as any)[field]}
                onChange={(e) =>
                  mutate(() =>
                    setSettings({
                      ...settings,
                      default_packaging: {
                        ...settings.default_packaging,
                        [field]: Number(e.target.value),
                      },
                    })
                  )
                }
              />
              {errors[`default_packaging.${field}`] && (
                <p className="mt-1 text-sm text-red-600">
                  {errors[`default_packaging.${field}`]}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Shipper Address */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Shipper Address
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Country
            </label>
            <select
              value={settings.shipper_address.country}
              disabled={DEMO_MODE}
              onChange={(e) => handleCountryChange(e.target.value)}
              className={selectCls("shipper_address.country")}
            >
              <option value="">Select a country</option>
              {countries.map((country) => (
                <option key={country.iso2} value={country.iso2}>
                  {country.name}
                </option>
              ))}
            </select>
            {errors["shipper_address.country"] && (
              <p className="mt-1 text-sm text-red-600">
                {errors["shipper_address.country"]}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              State/Province
            </label>
            <select
              value={settings.shipper_address.state}
              disabled={DEMO_MODE || !settings.shipper_address.country}
              onChange={(e) =>
                mutate(() =>
                  setSettings({
                    ...settings,
                    shipper_address: {
                      ...settings.shipper_address,
                      state: e.target.value,
                    },
                  })
                )
              }
              className={selectCls("shipper_address.state")}
            >
              <option value="">Select a state</option>
              {states.map((state) => (
                <option key={state.iso2} value={state.iso2}>
                  ({state.iso2}) {state.name}
                </option>
              ))}
            </select>
            {errors["shipper_address.state"] && (
              <p className="mt-1 text-sm text-red-600">
                {errors["shipper_address.state"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(settings.shipper_address)
            .filter(([key]) => !["country", "state"].includes(key))
            .map(([key, value]) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                  {key.replace(/_/g, " ")}
                </label>
                <input
                  type="text"
                  disabled={DEMO_MODE}
                  className={inputCls(`shipper_address.${key}`)}
                  value={value || ""}
                  onChange={(e) =>
                    handleNestedChange(
                      "shipper_address",
                      key,
                      e.target.value
                    )
                  }
                  placeholder={`Enter ${key.replace(/_/g, " ")}`}
                />
                {errors[`shipper_address.${key}`] && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors[`shipper_address.${key}`]}
                  </p>
                )}
              </div>
            ))}
        </div>
      </div>

      {/* API Credentials */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          API Credentials
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(settings.credentials).map(([key, value]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                {key.replace(/_/g, " ")}
              </label>
              <input
                type={key.includes("secret") ? "password" : "text"}
                disabled={DEMO_MODE}
                className={inputCls(`credentials.${key}`)}
                value={value}
                onChange={(e) =>
                  handleNestedChange("credentials", key, e.target.value)
                }
                placeholder={`Enter ${key.replace(/_/g, " ")}`}
              />
              {errors[`credentials.${key}`] && (
                <p className="mt-1 text-sm text-red-600">
                  {errors[`credentials.${key}`]}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Allowed Services */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Allowed Services
        </h3>
        <Autocomplete
          multiple
          disabled={DEMO_MODE}
          options={Object.values(FedExServiceType)}
          value={settings.allowed_services}
          onChange={(_, value) => handleChange("allowed_services", value)}
          renderInput={(params) => (
            <TextField
              {...params}
              variant="outlined"
              placeholder="Choose FedEx services"
              className="w-full"
            />
          )}
        />
      </div>

      {/* Save Button — hidden in demo mode */}
      {!DEMO_MODE && (
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (
              <span className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </span>
            ) : (
              "Save Settings"
            )}
          </button>
        </div>
      )}
    </div>
  );
};

// export default FedexShipping


const ShippingPage=()=>{
  const [tab, setTab] = useState(0);

  return(
    <Box>  
        <Tabs value={tab} onChange={(_, newValue) => setTab(newValue)}>
          <Tab label="Flat rate" />
          <Tab label="Fedex" />
          <Tab label="UPS" />
          <Tab label="USPS" />
        </Tabs>

        <Box mt={2}>
          {tab === 0 && <div><FlatRateShipping></FlatRateShipping></div>}
          {tab === 1 && <div><FedexShipping></FedexShipping></div>}
          {tab === 2 && <div></div>}
        </Box>
    </Box>    
    )
}
export default ShippingPage
