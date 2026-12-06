import React, { useState, useEffect } from 'react';
import { getFedexSettings } from '../../../api';

// Types
type Rate = {
  id: string;
  service: string;
  cost: string;
  eta: string;
  carrier: string;
  costValue: number; // Added for cost comparison
};

type PackageDimensions = {
  height: string;
  width: string;
  length: string;
  weight: string;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  customerChoice: {
    carrier: string;
    service: string;
    cost: number;
  };
  orderId?: number;
};

// Mock data - now with costValue for calculations
const mockRates: Record<string, Rate[]> = {
  fedex: [
    { id: "1", service: "FedEx Ground", cost: "$10.50", eta: "3 days", carrier: "fedex", costValue: 10.50 },
    { id: "2", service: "FedEx Express", cost: "$25.00", eta: "1 day", carrier: "fedex", costValue: 25.00 },
    { id: "3", service: "FedEx 2Day", cost: "$18.75", eta: "2 days", carrier: "fedex", costValue: 18.75 },
  ],
  ups: [
    { id: "1", service: "UPS Ground", cost: "$9.99", eta: "4 days", carrier: "ups", costValue: 9.99 },
    { id: "2", service: "UPS Next Day Air", cost: "$29.00", eta: "1 day", carrier: "ups", costValue: 29.00 },
    { id: "3", service: "UPS 2nd Day Air", cost: "$16.50", eta: "2 days", carrier: "ups", costValue: 16.50 },
  ],
  usps: [
    { id: "1", service: "USPS Priority Mail", cost: "$8.00", eta: "5 days", carrier: "usps", costValue: 8.00 },
    { id: "2", service: "USPS Priority Mail Express", cost: "$20.00", eta: "2 days", carrier: "usps", costValue: 20.00 },
    { id: "3", service: "USPS First Class", cost: "$5.50", eta: "7 days", carrier: "usps", costValue: 5.50 },
  ],
};

// Carrier Logos
const CarrierLogo: React.FC<{ carrier: string; size?: 'sm' | 'md' | 'lg' }> = ({ carrier, size = 'md' }) => {
  const sizeClass = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  }[size];

  const carrierColors = {
    fedex: 'bg-purple-100 text-purple-800',
    ups: 'bg-brown-100 text-brown-800',
    usps: 'bg-blue-100 text-blue-800'
  };

  return (
    <div className={`inline-flex items-center justify-center rounded-full ${sizeClass} ${carrierColors[carrier as keyof typeof carrierColors] || 'bg-gray-100 text-gray-800'} font-bold text-xs`}>
      {carrier.toUpperCase().slice(0, 2)}
    </div>
  );
};

// Loading Spinner
const LoadingSpinner: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const sizeClass = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  }[size];

  return (
    <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-blue-600 ${sizeClass}`} />
  );
};

// Warning Banner Component
const WarningBanner: React.FC<{ 
  type: 'carrier' | 'service'; 
  customerCarrier: string;
  selectedCarrier: string;
  customerService?: string;
  selectedService?: string;
}> = ({ type, customerCarrier, selectedCarrier, customerService, selectedService }) => {
  if (type === 'carrier') {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
        <div className="flex items-center">
          <svg className="w-4 h-4 text-yellow-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="text-yellow-800 text-sm font-medium">
            Different Carrier Selected
          </span>
        </div>
        <p className="text-yellow-700 text-sm mt-1">
          Customer chose <strong>{customerCarrier}</strong> but you selected <strong>{selectedCarrier}</strong>. 
          This may affect customer expectations.
        </p>
      </div>
    );
  }

  if (type === 'service' && customerService && selectedService) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
        <div className="flex items-center">
          <svg className="w-4 h-4 text-yellow-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="text-yellow-800 text-sm font-medium">
            Different Service Selected
          </span>
        </div>
        <p className="text-yellow-700 text-sm mt-1">
          Customer chose <strong>{customerService}</strong> but you selected <strong>{selectedService}</strong>. 
          Delivery time and cost may differ from customer expectations.
        </p>
      </div>
    );
  }

  return null;
};

// Cost Difference Display
const CostDifference: React.FC<{ 
  customerCost: number; 
  selectedCost: number;
  customerCarrier: string;
  selectedCarrier: string;
}> = ({ customerCost, selectedCost, customerCarrier, selectedCarrier }) => {
  const difference = selectedCost - customerCost;
  const isSameCarrier = customerCarrier.toLowerCase() === selectedCarrier.toLowerCase();
  const isCredit = difference < 0;
  const isDebit = difference > 0;

  if (difference === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 mt-3">
        <div className="flex items-center justify-between">
          <span className="text-green-800 text-sm font-medium">Cost Match</span>
          <span className="text-green-700 text-sm">No cost difference</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`border rounded-lg p-3 mt-3 ${isCredit ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
      <div className="flex items-center justify-between">
        <span className={`text-sm font-medium ${isCredit ? 'text-green-800' : 'text-red-800'}`}>
          {isCredit ? 'Credit to Customer' : 'Additional Charge'}
        </span>
        <span className={`text-sm ${isCredit ? 'text-green-700' : 'text-red-700'}`}>
          {isCredit ? '-' : '+'}${Math.abs(difference).toFixed(2)}
        </span>
      </div>
      <p className={`text-xs mt-1 ${isCredit ? 'text-green-700' : 'text-red-700'}`}>
        Customer paid ${customerCost.toFixed(2)} for {customerCarrier}, 
        you selected ${selectedCost.toFixed(2)} for {selectedCarrier}
        {!isSameCarrier && ' (different carrier)'}
      </p>
    </div>
  );
};

export const DeliveryPopup: React.FC<Props> = ({ 
  isOpen, 
  onClose, 
  customerChoice,
  orderId 
}) => {
  const [carrier, setCarrier] = useState<string | null>(null);
  const [packagingStep, setPackagingStep] = useState(false);
  const [rates, setRates] = useState<Rate[]>([]);
  const [selectedRate, setSelectedRate] = useState<Rate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [numPackages, setNumPackages] = useState(1);
  const [packages, setPackages] = useState<PackageDimensions[]>([
    { height: "", width: "", length: "", weight: "" }
  ]);

  const [dimUnit, setDimUnit] = useState<"cm" | "in">("cm");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");

  // Reset state when popup closes
  useEffect(() => {
    if (!isOpen) {
      setCarrier(null);
      setPackagingStep(false);
      setSelectedRate(null);
      setNumPackages(1);
      setPackages([{ height: "", width: "", length: "", weight: "" }]);
      setError(null);
    }
  }, [isOpen]);

  const loadFedexDefaultWeghtDimensions = async (currentNumPackages: number) => {
    const settings = await getFedexSettings();
    setDimUnit(settings.default_packaging.dimensions_units.toLowerCase() as 'cm' | 'in');
    setWeightUnit(settings.default_packaging.weight_unit.toLowerCase() as 'kg' | 'lb');  
    
    const newPackages = Array.from({ length: currentNumPackages }, (_, i) => {
      // Check if current package has any user-entered data
      const currentPackage = packages[i];
      const hasUserData = currentPackage && 
        (currentPackage.height !== "" || 
         currentPackage.width !== "" || 
         currentPackage.length !== "" || 
         currentPackage.weight !== "");
      
      // Keep existing package data if user has entered anything, otherwise use defaults
      return hasUserData ? currentPackage : {
        weight: settings.default_packaging.weight.toString(),
        height: settings.default_packaging.height.toString(),
        length: settings.default_packaging.length.toString(),
        width: settings.default_packaging.width.toString(),
      };
    });
    
    setPackages(newPackages);
  };

  const handleCarrierClick = async (carrierName: string) => {
    setCarrier(carrierName);
    setSelectedRate(null);
    setError(null);
    
    if (carrierName === "fedex") {
      await loadFedexDefaultWeghtDimensions(numPackages);
    } else {
      // For other carriers, reset to empty packages
      setPackages(Array.from({ length: numPackages }, () => 
        ({ height: "", width: "", length: "", weight: "" })
      ));
    }
    
    // Simulate API call delay
    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setRates(mockRates[carrierName] || []);
    } catch (err) {
      setError('Failed to load rates');
    } finally {
      setLoading(false);
    }
  };

  const handlePackageChange = (
    index: number,
    field: keyof PackageDimensions,
    value: string
  ) => {
    // Allow only numbers and decimal points
    if (value && !/^\d*\.?\d*$/.test(value)) return;

    const updated = [...packages];
    updated[index] = { ...updated[index], [field]: value };
    setPackages(updated);
  };

  const handleNumPackagesChange = async (value: number) => {
    setNumPackages(value);
    
    if (carrier === "fedex") {
      await loadFedexDefaultWeghtDimensions(value);
    } else {
      // For other carriers, create empty packages
      const newPackages = Array.from({ length: value }, (_, i) => 
        packages[i] || { height: "", width: "", length: "", weight: "" }
      );
      setPackages(newPackages);
    }
  };

  // Rest of the component remains the same...
  const handleBack = () => {
    if (packagingStep) {
      setPackagingStep(false);
      setError(null);
    } else if (carrier) {
      setCarrier(null);
      setError(null);
    }
  };

  const validatePackages = (): boolean => {
    for (const pkg of packages) {
      if (!pkg.height || !pkg.width || !pkg.length || !pkg.weight) {
        return false;
      }
      if (parseFloat(pkg.weight) <= 0) {
        return false;
      }
    }
    return true;
  };

  const handleNextToRates = () => {
    if (!validatePackages()) {
      setError('Please fill in all package dimensions with valid values');
      return;
    }
    setPackagingStep(true);
    setError(null);
  };

  const handleCreateShipment = async () => {
    if (!selectedRate || !carrier) return;

    setLoading(true);
    setError(null);

    try {
      // Simulate API call to create shipment
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Mock API response
      const mockResponse = {
        success: true,
        trackingNumber: `TRK${Date.now()}`,
        labelUrl: `https://${carrier}.com/labels/${orderId}`,
        cost: selectedRate.costValue,
        carrier: carrier,
        service: selectedRate.service
      };

      console.log('Shipment created:', mockResponse);
      console.log('Package details:', packages, dimUnit, weightUnit);

      alert(`Shipment created successfully!\nTracking: ${mockResponse.trackingNumber}\nCarrier: ${carrier}\nService: ${selectedRate.service}`);
      
      // Reset and close
      onClose();
    } catch (err) {
      setError('Failed to create shipment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Check if different carrier was selected
  const isDifferentCarrier = carrier && customerChoice.carrier.toLowerCase() !== carrier.toLowerCase();
  
  // Check if different service was selected (when a rate is selected)
  const isDifferentService = selectedRate && 
    carrier && 
    customerChoice.carrier.toLowerCase() === carrier.toLowerCase() &&
    customerChoice.service.toLowerCase() !== selectedRate.service.toLowerCase();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Create Shipping Label
              </h2>
              {orderId && (
                <p className="text-sm text-gray-600 mt-1">Order #{orderId}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-2 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Customer Choice Banner - Always visible */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="font-medium text-blue-900 mb-2">Customer's Shipping Choice</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-800">
                    <strong>{customerChoice.carrier} {customerChoice.service}</strong>
                  </p>
                  <p className="text-blue-700 text-sm">
                    Paid {formatCurrency(customerChoice.cost)} • Expected delivery based on customer selection
                  </p>
                </div>
                <CarrierLogo carrier={customerChoice.carrier.toLowerCase()} />
              </div>
            </div>

            {/* Step 1: Carrier Selection */}
            {!carrier && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Select Shipping Carrier</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.keys(mockRates).map((carrierKey) => (
                      <button
                        key={carrierKey}
                        onClick={() => handleCarrierClick(carrierKey)}
                        className="flex flex-col items-center p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all duration-200"
                      >
                        <CarrierLogo carrier={carrierKey} size="lg" />
                        <span className="mt-2 font-medium text-gray-900 capitalize">
                          {carrierKey}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Package Details */}
            {carrier && !packagingStep && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2">
                  <CarrierLogo carrier={carrier} />
                  <h3 className="text-lg font-medium text-gray-900 capitalize">{carrier} Package Details</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Number of Packages
                    </label>
                    <select
                      value={numPackages}
                      onChange={(e) => handleNumPackagesChange(Number(e.target.value))}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} Package{n > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Dimension Unit
                    </label>
                    <select
                      value={dimUnit}
                      onChange={(e) => setDimUnit(e.target.value as "cm" | "in")}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="cm">Centimeters (cm)</option>
                      <option value="in">Inches (in)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weight Unit
                    </label>
                    <select
                      value={weightUnit}
                      onChange={(e) => setWeightUnit(e.target.value as "kg" | "lb")}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="kg">Kilograms (kg)</option>
                      <option value="lb">Pounds (lb)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  {packages.map((pkg, i) => (
                    <div key={i} className="border border-gray-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-3">Package {i + 1}</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Height ({dimUnit})
                          </label>
                          <input
                            type="text"
                            value={pkg.height}
                            onChange={(e) => handlePackageChange(i, "height", e.target.value)}
                            placeholder={`0.00`}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Width ({dimUnit})
                          </label>
                          <input
                            type="text"
                            value={pkg.width}
                            onChange={(e) => handlePackageChange(i, "width", e.target.value)}
                            placeholder={`0.00`}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Length ({dimUnit})
                          </label>
                          <input
                            type="text"
                            value={pkg.length}
                            onChange={(e) => handlePackageChange(i, "length", e.target.value)}
                            placeholder={`0.00`}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Weight ({weightUnit})
                          </label>
                          <input
                            type="text"
                            value={pkg.weight}
                            onChange={(e) => handlePackageChange(i, "weight", e.target.value)}
                            placeholder={`0.00`}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Rate Selection */}
            {carrier && packagingStep && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2">
                  <CarrierLogo carrier={carrier} />
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 capitalize">{carrier} Shipping Rates</h3>
                    <p className="text-sm text-gray-600">Select a shipping service</p>
                  </div>
                </div>

                {/* Warnings */}
                {isDifferentCarrier && (
                  <WarningBanner 
                    type="carrier"
                    customerCarrier={customerChoice.carrier}
                    selectedCarrier={carrier}
                  />
                )}

                {loading ? (
                  <div className="flex justify-center py-8">
                    <LoadingSpinner size="lg" />
                  </div>
                ) : (
                  <div className="space-y-3">
                    {rates.map((rate) => (
                      <button
                        key={rate.id}
                        onClick={() => setSelectedRate(rate)}
                        className={`w-full text-left p-4 border-2 rounded-lg transition-all duration-200 ${
                          selectedRate?.id === rate.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium text-gray-900">{rate.service}</h4>
                            <p className="text-sm text-gray-600">Estimated delivery: {rate.eta}</p>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-semibold text-gray-900">{rate.cost}</div>
                            <div className="text-xs text-gray-500">excl. taxes</div>
                          </div>
                        </div>
                        
                        {/* Show cost difference when rate is selected */}
                        {selectedRate?.id === rate.id && (
                          <CostDifference 
                            customerCost={customerChoice.cost}
                            selectedCost={rate.costValue}
                            customerCarrier={customerChoice.carrier}
                            selectedCarrier={carrier}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {/* Service Warning (shown after rate selection) */}
                {selectedRate && isDifferentService && (
                  <WarningBanner 
                    type="service"
                    customerCarrier={customerChoice.carrier}
                    selectedCarrier={carrier}
                    customerService={customerChoice.service}
                    selectedService={selectedRate.service}
                  />
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
            <div className="flex space-x-3">
              {carrier && (
                <button
                  onClick={handleBack}
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  Back
                </button>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>

              {!carrier ? (
                <button
                  onClick={() => {}} // No default selection now
                  disabled={true}
                  className="px-4 py-2 text-sm font-medium text-gray-400 bg-gray-100 rounded-md cursor-not-allowed"
                >
                  Select a Carrier
                </button>
              ) : !packagingStep ? (
                <button
                  onClick={handleNextToRates}
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {loading ? <LoadingSpinner size="sm" /> : 'View Rates'}
                </button>
              ) : (
                <button
                  onClick={handleCreateShipment}
                  disabled={!selectedRate || loading}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center space-x-2"
                >
                  {loading && <LoadingSpinner size="sm" />}
                  <span>Create Shipment & Print Label</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};