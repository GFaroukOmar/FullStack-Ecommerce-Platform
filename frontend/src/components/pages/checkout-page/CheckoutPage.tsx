import React, { useState, useEffect } from "react";
import { useStripe, useElements, Elements, CardElement } from "@stripe/react-stripe-js";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { loadStripe } from "@stripe/stripe-js";

// Components
import NavBar from "../../NavBar";
import { DeliveryIcon, PaymentMethodIcon, PaypalIcon } from "../../Icons";
import { useCart } from "../../../hooks/CartContext";
import { ProgressSpinner } from "primereact/progressspinner";

// Types & API
import { Country, State, City, PaymentRequest, CheckoutShippingService } from "../../../types";
import { 
  getCheckoutShippingServices, 
  getCities, 
  getClientSecretKey, 
  getCountries, 
  getStatesByCountry, 
  paypalCreateOrder,
  getPaymentMethodsStatus, 
  getPaymentPublicKey,
  placeCODOrder
} from "../../../api";
import { useNavigate } from "react-router-dom";
import { useNotification } from "../../../hooks/useNotification";
import { backendApiUrl, currency } from "../../../utils";
import EmptyCartPage from "../shop-page/EmptyCart";
import MyFooter from "../../MyFooter";

/* -------------------- Types -------------------- */
interface ContactInformation {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
}

interface ShippingAddress {
  addressLine1: string;
  addressLine2: string;
  zipCode: string;
  country: Country | null;
  state: State | null;
  // city: City | null;
  city: string | null;
}

type PaymentMethod = "credit-card" | "paypal" | "cod";

interface PaymentMethodsStatus {
  stripe: boolean;
  paypal: boolean;
  cash_on_delivery: boolean;
}

/* -------------------- Custom Hooks -------------------- */
const useCountries = () => {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCountries = async () => {
      try {
        const data = await getCountries();
        setCountries(data);
      } catch (err) {
        console.error('Failed to fetch countries', err);
      } finally {
        setLoading(false);
      }
    };
    loadCountries();
  }, []);

  return { countries, loading };
};

const usePaymentMethodsStatus = () => {
  const [paymentMethodsStatus, setPaymentMethodsStatus] = useState<PaymentMethodsStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPaymentMethodsStatus = async () => {
      try {
        const data = await getPaymentMethodsStatus();
        setPaymentMethodsStatus(data);
      } catch (err) {
        console.error('Failed to fetch payment methods status', err);
      } finally {
        setLoading(false);
      }
    };
    loadPaymentMethodsStatus();
  }, []);

  return { paymentMethodsStatus, loading };
};

/* -------------------- Subcomponents -------------------- */

const StepIndicator = ({ currentStep }: { currentStep: number }) => {
  const steps = ['Contact Info', 'Shipping', 'Payment'];
  
  return (
    <div className="flex justify-center mb-8">
      <div className="flex items-center space-x-4">
        {steps.map((step, index) => (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 ${
                index + 1 <= currentStep 
                  ? 'bg-black border-black text-white' 
                  : 'bg-white border-gray-300 text-gray-500'
              }`}>
                {index + 1}
              </div>
              <span className={`text-xs mt-1 font-medium ${
                index + 1 <= currentStep ? 'text-black' : 'text-gray-500'
              }`}>
                {step}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`w-16 h-0.5 ${
                index + 1 < currentStep ? 'bg-black' : 'bg-gray-300'
              }`} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

const ContactForm = ({
  contactInfo,
  onChange,
  errors,
  touched,
  onBlur,
}: {
  contactInfo: ContactInformation;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  errors: { [k: string]: string };
  touched: { [k: string]: boolean };
  onBlur: (field: string) => void;
}) => (
  <div className="bg-white rounded-lg border border-gray-300 p-6 mb-6">
    <div className="flex items-center space-x-3 mb-6">
      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center border border-gray-300">
        <span className="text-black font-semibold">1</span>
      </div>
      <h3 className="text-xl font-semibold text-black">Contact Information</h3>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <label className="block text-sm font-medium text-black mb-2">First Name *</label>
        <input
          type="text"
          name="firstName"
          value={contactInfo.firstName}
          placeholder="Enter your first name"
          onChange={onChange}
          onBlur={() => onBlur("firstName")}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        />
        {touched.firstName && errors.firstName && (
          <span className="text-red-600 text-xs mt-1 block">{errors.firstName}</span>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Last Name *</label>
        <input
          type="text"
          name="lastName"
          value={contactInfo.lastName}
          placeholder="Enter your last name"
          onChange={onChange}
          onBlur={() => onBlur("lastName")}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        />
        {touched.lastName && errors.lastName && (
          <span className="text-red-600 text-xs mt-1 block">{errors.lastName}</span>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Phone Number *</label>
        <input
          type="text"
          name="phoneNumber"
          minLength={7}
          value={contactInfo.phoneNumber}
          placeholder="Enter your phone number"
          onChange={onChange}
          onBlur={() => onBlur("phoneNumber")}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        />
        {touched.phoneNumber && errors.phoneNumber && (
          <span className="text-red-600 text-xs mt-1 block">{errors.phoneNumber}</span>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Email Address *</label>
        <input
          type="email"
          name="email"
          value={contactInfo.email}
          placeholder="Enter your email"
          onChange={onChange}
          onBlur={() => onBlur("email")}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        />
        {touched.email && errors.email && (
          <span className="text-red-600 text-xs mt-1 block">{errors.email}</span>
        )}
      </div>
    </div>
  </div>
);

const AddressForm = ({
  countries,
  states,
  cities,
  selectedCountryId,
  selectedStateId,
  selectedCityId,
  shippingAddress,
  onCountryChange,
  onStateChange,
  onCityChange,
  onShippingChange,
  onZipCodeChange,
  errors,
  touched,
  onBlur,
}: {
  countries: Country[];
  states: State[];
  cities: City[];
  selectedCountryId: number | null;
  selectedStateId: number | null;
  selectedCityId: number | null;
  shippingAddress: ShippingAddress;
  onCountryChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onStateChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onCityChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onShippingChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onZipCodeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  errors: { [k: string]: string };
  touched: { [k: string]: boolean };
  onBlur: (field: string) => void;
}) => (
  <div className="bg-white rounded-lg border border-gray-300 p-6 mb-6">
    <div className="flex items-center space-x-3 mb-6">
      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center border border-gray-300">
        <span className="text-black font-semibold">2</span>
      </div>
      <h3 className="text-xl font-semibold text-black">Shipping Address</h3>
    </div>
    
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-black mb-2">Street Address *</label>
        <input
          type="text"
          name="addressLine1"
          value={shippingAddress.addressLine1}
          placeholder="Enter your street address"
          onChange={onShippingChange}
          onBlur={() => onBlur("address")}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        />
        {touched.address && errors.address && (
          <span className="text-red-600 text-xs mt-1 block">{errors.address}</span>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-black mb-2">Apartment, Suite, etc. (Optional)</label>
        <input
          type="text"
          name="addressLine2"
          value={shippingAddress.addressLine2}
          placeholder="Apartment, suite, unit, etc."
          onChange={onShippingChange}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-black mb-2">Country *</label>
          <select
            name="country"
            value={selectedCountryId ?? ""}
            onChange={onCountryChange}
            onBlur={() => onBlur("country")}
            className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
          >
            <option value="">Select country</option>
            {countries.map((country) => (
              <option key={country.id} value={String(country.id)}>
                {country.name}
              </option>
            ))}
          </select>
          {touched.country && errors.country && (
            <span className="text-red-600 text-xs mt-1 block">{errors.country}</span>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-black mb-2">State *</label>
          <select
            name="state"
            value={selectedStateId ?? ""}
            onChange={onStateChange}
            onBlur={() => onBlur("state")}
            disabled={!selectedCountryId}
            className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all disabled:bg-gray-100"
          >
            <option value="">Select state</option>
            {states.map((state) => (
              <option key={state.id} value={String(state.id)}>
                {state.name}
              </option>
            ))}
          </select>
          {touched.state && errors.state && (
            <span className="text-red-600 text-xs mt-1 block">{errors.state}</span>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-black mb-2">ZIP Code *</label>
          <input
            type="text"
            name="zipCode"
            value={shippingAddress.zipCode}
            placeholder="Enter ZIP code"
            onChange={onZipCodeChange}
            onBlur={() => onBlur("zipCode")}
            className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
          />
          {touched.zipCode && errors.zipCode && (
            <span className="text-red-600 text-xs mt-1 block">{errors.zipCode}</span>
          )}
        </div>
      </div>

      <div className="md:w-1/2">
        <label className="block text-sm font-medium text-black mb-2">City</label>
        {/* <select
          name="city"
          value={selectedCityId ?? ""}
          onChange={onCityChange}
          onBlur={() => onBlur("city")}
          disabled={!selectedStateId}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all disabled:bg-gray-100"
        >
          <option value="">Select city</option>
          {cities.map((city) => (
            <option key={city.id} value={String(city.id)}>
              {city.name}
            </option>
          ))}
        </select> */}
        <input name="city" onChange={e=>onCityChange(e)} value={shippingAddress.city || ''} className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all" />
      </div>
    </div>
  </div>
);

const ShippingMethods = ({
  availableShippingMethods,
  isLoadingShippingServices,
  selectedShippingMethod,
  onShippingMethodChange,
  errors,
  touched,
  onBlur,
}: {
  availableShippingMethods: CheckoutShippingService[] | null;
  isLoadingShippingServices: boolean;
  selectedShippingMethod: CheckoutShippingService | null;
  onShippingMethodChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  errors: { [k: string]: string };
  touched: { [k: string]: boolean };
  onBlur: (field: string) => void;
}) => (
  <div className="bg-white rounded-lg border border-gray-300 p-6 mb-6">
    <div className="flex items-center space-x-3 mb-6">
      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center border border-gray-300">
        <span className="text-black font-semibold">3</span>
      </div>
      <h3 className="text-xl font-semibold text-black">Shipping Method</h3>
    </div>
    
    {availableShippingMethods === null ? (
      <div className="text-center py-8">
        <div className="text-gray-500 mb-2">📍</div>
        <p className="text-gray-600">Shipping rates will be calculated after you enter your address</p>
      </div>
    ) : availableShippingMethods.length === 0 ? (
      <div className="text-center py-8">
        <div className="text-red-600 mb-2">🚫</div>
        <p className="text-red-600 font-medium">No shipping methods available for this address</p>
      </div>
    ) : isLoadingShippingServices ? (
      <div className="flex justify-center py-8">
        <ProgressSpinner />
      </div>
    ) : (
      <div className="space-y-4">
        <label className="block text-sm font-medium text-black mb-2">Choose Shipping Option *</label>
        <select
          name="shippingMethod"
          value={selectedShippingMethod?.service_id || ""}
          onChange={onShippingMethodChange}
          onBlur={() => onBlur("shippingMethod")}
          className="w-full p-3 border border-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
        >
          <option value="">Select shipping method</option>
          {availableShippingMethods.map((shippingService) => (
            <option key={shippingService.service_id} value={shippingService.service_id}>
              {shippingService.service_name} - 
              {shippingService.currency === "USD" ? "$" : shippingService.currency === "EU" ? "€" : shippingService.currency}
              {shippingService.price} ({shippingService.estimated_days})
            </option>
          ))}
        </select>
        
        {touched.shippingMethod && errors.shippingMethod && (
          <span className="text-red-600 text-xs mt-1 block">{errors.shippingMethod}</span>
        )}
      </div>
    )}
  </div>
);

const PaymentMethods = ({
  selectedPaymentMethod,
  onPaymentMethodChange,
  errors,
  touched,
  onBlur,
  onCardChange,
  paymentMethodsStatus,
  isFormComplete,
  isShippingSelected,
}: {
  selectedPaymentMethod: PaymentMethod | "";
  onPaymentMethodChange: (method: PaymentMethod) => void;
  errors: { [k: string]: string };
  touched: { [k: string]: boolean };
  onBlur: (field: string) => void;
  onCardChange: (event: any) => void;
  paymentMethodsStatus: PaymentMethodsStatus | null;
  isFormComplete: boolean;
  isShippingSelected: boolean;
}) => {
  const paymentOptions = [
    { 
      value: "credit-card" as PaymentMethod, 
      label: "Credit Card", 
      icon: <PaymentMethodIcon />,
      description: "Pay securely with your credit card",
      enabled: paymentMethodsStatus?.stripe ?? false
    },
    { 
      value: "paypal" as PaymentMethod, 
      label: "PayPal", 
      icon: <PaypalIcon />,
      description: "Pay with your PayPal account",
      enabled: paymentMethodsStatus?.paypal ?? false
    },
    { 
      value: "cod" as PaymentMethod, 
      label: "Cash on Delivery", 
      icon: <DeliveryIcon />,
      description: "Pay when you receive your order",
      enabled: paymentMethodsStatus?.cash_on_delivery ?? false
    },
  ].filter(option => option.enabled);

  const isPaymentEnabled = isFormComplete && isShippingSelected;

  if (paymentOptions.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-300 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center border border-gray-300">
            <span className="text-black font-semibold">4</span>
          </div>
          <h3 className="text-xl font-semibold text-black">Payment Method</h3>
        </div>
        <div className="text-center py-8">
          <div className="text-red-600 mb-2">⚠️</div>
          <p className="text-red-600 font-medium">No payment methods are currently available</p>
          <p className="text-gray-600 text-sm mt-2">Please try again later or contact support</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-300 p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center border border-gray-300">
          <span className="text-black font-semibold">4</span>
        </div>
        <h3 className="text-xl font-semibold text-black">Payment Method</h3>
      </div>
      
      {!isPaymentEnabled && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-yellow-700 text-sm">
            Complete your contact information and select a shipping method to enable payment options
          </p>
        </div>
      )}
      
      <div className="space-y-4">
        {paymentOptions.map((method) => (
          <div key={method.value}>
            <div
              className={`flex items-center justify-between p-4 border-2 rounded-lg cursor-pointer transition-all ${
                selectedPaymentMethod === method.value
                  ? "border-black bg-gray-50"
                  : !isPaymentEnabled
                  ? "border-gray-200 bg-gray-100 cursor-not-allowed opacity-60"
                  : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
              }`}
              onClick={() => isPaymentEnabled && onPaymentMethodChange(method.value)}
            >
              <div className="flex items-center space-x-4">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={selectedPaymentMethod === method.value}
                  onChange={() => isPaymentEnabled && onPaymentMethodChange(method.value)}
                  onBlur={() => onBlur("paymentMethod")}
                  disabled={!isPaymentEnabled}
                  className="h-5 w-5 text-black focus:ring-black disabled:cursor-not-allowed"
                />
                <div>
                  <label className={`text-sm font-medium cursor-pointer ${
                    !isPaymentEnabled ? "text-gray-500 cursor-not-allowed" : "text-black"
                  }`}>
                    {method.label}
                  </label>
                  <p className="text-xs text-gray-600 mt-1">{method.description}</p>
                </div>
              </div>
              <div className={`${!isPaymentEnabled ? "text-gray-400" : "text-gray-600"}`}>
                {method.icon}
              </div>
            </div>

            {selectedPaymentMethod === method.value && method.value === "credit-card" && (
              <div className="mt-4 p-4 border border-gray-300 rounded-lg bg-gray-50">
                <label className="block text-sm font-medium text-black mb-3">Card Details</label>
                <div className="p-3 border border-gray-400 rounded-lg bg-white">
                  <CardElement 
                    onChange={onCardChange}
                    options={{
                      style: {
                        base: {
                          fontSize: '16px',
                          color: '#000000',
                          '::placeholder': {
                            color: '#666666',
                          },
                        },
                      },
                    }}
                  />
                </div>
                {errors.cardNotValid && (
                  <span className="text-red-600 text-xs mt-2 block">{errors.cardNotValid}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      
      {touched.paymentMethod && errors.paymentMethod && (
        <span className="text-red-600 text-xs mt-3 block">{errors.paymentMethod}</span>
      )}
    </div>
  );
};

const PayPalCheckout = ({ 
  checkoutObject, 
  isDisabled 
}: { 
  checkoutObject: PaymentRequest;
  isDisabled: boolean;
}) => {
  const [clientId,setClientId] = useState<string>()  
  console.log("getPaymentPublic key for paypal is " ,clientId)
  const navigate = useNavigate();
  useEffect(()=>{
    getPaymentPublicKey("paypal").then(data=>setClientId(data))
  },[])
  if(!clientId) return(
    <div>
      <p>Waiting for paypal...</p>
    </div>
  )
  return (
    <div className="mt-4">
      <PayPalScriptProvider options={{ clientId }}>
        <PayPalButtons
          fundingSource={"paypal"}
          style={{ 
            layout: "vertical",
            shape: "rect",
            color: "black",
            height: 45
          }}
          disabled={isDisabled}
          createOrder={async () => {
            try{
              const order = await paypalCreateOrder(checkoutObject);
              console.log("paypal createOrder response:",order)
              return order.paypal_order_id;

            }
            catch (error) {
              console.log("paypal creation failed:",error)
            }
          }}
          onApprove={async (data) => {
            const res = await fetch(backendApiUrl+"/payment/paypal/capture-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderId: data.orderID }),
            });
            const details = await res.json();
            navigate(`/thank-you?orderId=${details.orderId}&amount=${details.amount}&currency=${currency}`)
            // console.log("Payment successful!", details);
            
          }}
        />
      </PayPalScriptProvider>
    </div>
  );
};

const CheckoutSummary = ({ 
  selectedShippingMethod, 
  isPaymentDisabled,
  onPlaceOrder,
  selectedPaymentMethod,
  isFormComplete,
  createCheckoutObject
}: { 
  selectedShippingMethod?: CheckoutShippingService | null;
  isPaymentDisabled: boolean;
  onPlaceOrder: () => void;
  selectedPaymentMethod: PaymentMethod | "";
  isFormComplete: boolean;
  createCheckoutObject: () => PaymentRequest;
}) => {
  const cart = useCart();
  
  const shippingPrice = selectedShippingMethod?.price || 0;
  const subtotal = cart.items.reduce((sum, item) => {
    return sum + (item.discountPrice ?? item.price) * item.cartQuantity;
  }, 0);
  
  const total = subtotal + shippingPrice;

  const getPaymentButtonText = () => {
    if (!isFormComplete) return "Complete Form to Continue";
    if (!selectedShippingMethod) return "Select Shipping Method";
    if (!selectedPaymentMethod) return "Select Payment Method";
    
    switch (selectedPaymentMethod) {
      case "paypal":
        return "Pay with PayPal";
      case "credit-card":
        return "Pay with Credit Card";
      case "cod":
        return "Place Order (Cash on Delivery)";
      default:
        return "Place Order";
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-300 p-6 sticky top-6">
      <h3 className="text-xl font-bold text-black mb-6 pb-4 border-b border-gray-300">Order Summary</h3>
      
      <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
        {cart.items.map((item, index) => (
          <div key={index} className="flex items-center space-x-3">
            <img 
              src={item.thumbnailImage} 
              alt={item.productName}
              className="w-16 h-16 object-cover rounded-lg border border-gray-300"
            />
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-black truncate">{item.productName}</div>
              {item.attributes && (
                <div className="text-xs text-gray-600 mt-1">
                  {item.attributes.map(attr => (
                    <span key={attr.attributeName} className="mr-2">
                      {attr.attributeName}: {attr.value}
                    </span>
                  ))}
                </div>
              )}
              <div className="text-xs text-gray-600 mt-1">Qty: {item.cartQuantity}</div>
            </div>
            <div className="font-semibold text-sm text-black">
              ${((item.discountPrice ?? item.price) * item.cartQuantity).toFixed(2)}
            </div>
          </div>
        ))}
      </div>
      
      <div className="space-y-3 text-sm border-t border-gray-300 pt-4">
        <div className="flex justify-between text-gray-700">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-700">
          <span>Shipping</span>
          <span>${shippingPrice.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-bold text-lg text-black pt-2 border-t border-gray-300">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>

      {/* Payment Button - Only show for non-PayPal methods */}
      {selectedPaymentMethod !== "paypal" && (
        <button
          onClick={onPlaceOrder}
          disabled={isPaymentDisabled}
          className={`w-full py-4 px-6 rounded-lg font-semibold text-white mt-6 transition-all duration-200 ${
            isPaymentDisabled
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-black hover:bg-gray-800 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          }`}
        >
          {getPaymentButtonText()}
        </button>
      )}
      
      {/* Show PayPal button in summary when selected */}
      {selectedPaymentMethod === "paypal" && (
        <div className="mt-6">
          <PayPalCheckout 
            checkoutObject={createCheckoutObject()} 
            isDisabled={isPaymentDisabled}
          />
        </div>
      )}
      
      <div className="text-xs text-gray-600 text-center mt-4">
        🔒 Your payment information is secure and encrypted
      </div>
    </div>
  );
};

/* -------------------- Main Component -------------------- */

const ProfessionalCheckoutPage = () => {
  const stripe = useStripe();
  const elements = useElements();
  const cart = useCart();

  // Location data
  const { countries } = useCountries();
  const { paymentMethodsStatus } = usePaymentMethodsStatus();
  const [states, setStates] = useState<State[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  
  // Selected locations
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const navigate = useNavigate();
  const {addNotification} = useNotification()
  // Form data
  const [contactInfo, setContactInfo] = useState<ContactInformation>({
    firstName: "",
    lastName: "",
    phoneNumber: "",
    email: "",
  });

  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    addressLine1: "",
    addressLine2: "",
    zipCode: "",
    country: null,
    state: null,
    city: null,
  });

  // Shipping & Payment
  const [availableShippingMethods, setAvailableShippingMethods] = useState<CheckoutShippingService[] | null>(null);
  const [isLoadingShippingServices, setIsLoadingShippingServices] = useState(false);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<CheckoutShippingService | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | "">("");

  // Validation
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  // Current step for progress indicator
  const [currentStep, setCurrentStep] = useState(1);

  // Enhanced validation logic
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    // Contact validation
    if (!contactInfo.firstName.trim()) newErrors.firstName = "First name is required";
    if (!contactInfo.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!contactInfo.phoneNumber.trim()) newErrors.phoneNumber = "Phone number is required";
    if (!contactInfo.email.trim()) newErrors.email = "Email is required";
    if (contactInfo.email && !/\S+@\S+\.\S+/.test(contactInfo.email)) newErrors.email = "Email is invalid";
    
    // Shipping validation
    if (!shippingAddress.addressLine1.trim()) newErrors.address = "Address is required";
    if (!selectedCountryId) newErrors.country = "Country is required";
    if (!selectedStateId) newErrors.state = "State is required";
    if (!shippingAddress.zipCode.trim()) newErrors.zipCode = "Zip code is required";
    if (!selectedShippingMethod) newErrors.shippingMethod = "Shipping method is required";
    if (!selectedPaymentMethod) newErrors.paymentMethod = "Payment method is required";

    return newErrors;
  };

  // Check if all required fields are filled
  const isFormComplete = () => {
    const requiredFields = [
      contactInfo.firstName.trim(),
      contactInfo.lastName.trim(),
      contactInfo.phoneNumber.trim(),
      contactInfo.email.trim() && /\S+@\S+\.\S+/.test(contactInfo.email),
      shippingAddress.addressLine1.trim(),
      selectedCountryId,
      selectedStateId,
      shippingAddress.zipCode.trim(),
    ];

    return requiredFields.every(field => field);
  };

  const isShippingSelected = !!selectedShippingMethod;

  useEffect(() => {
    const newErrors = validateForm();
    setErrors(newErrors);
  }, [contactInfo, shippingAddress, selectedCountryId, selectedStateId, selectedShippingMethod, selectedPaymentMethod]);

  // Update current step based on form completion
  useEffect(() => {
    if (contactInfo.firstName && contactInfo.lastName && contactInfo.email && contactInfo.phoneNumber) {
      setCurrentStep(2);
    }
    if (shippingAddress.addressLine1 && selectedCountryId && selectedStateId && shippingAddress.zipCode) {
      setCurrentStep(3);
    }
    if (selectedShippingMethod) {
      setCurrentStep(4);
    }
  }, [contactInfo, shippingAddress, selectedCountryId, selectedStateId, selectedShippingMethod]);

  // Checkout object creation
  const createCheckoutObject = (): PaymentRequest => {
    if (!selectedShippingMethod) throw new Error("No shipping method selected!");
    if (!shippingAddress.country || !shippingAddress.state) {
      throw new Error("Country or state not selected");
    }

    return {
      contactInformation: contactInfo,
      shipping: {
        ...shippingAddress,
        countryId: shippingAddress.country?.id,
        stateId: shippingAddress.state?.id,
        // cityId: shippingAddress.city?.id,
        city: shippingAddress.city || '',
        shippingCarrier: selectedShippingMethod.carrier,
        shippingRuleId: selectedShippingMethod.carrier === "FLAT_RATE" ? Number(selectedShippingMethod.service_id) : undefined,
        signature: selectedShippingMethod.signature,
        zipCode: shippingAddress.zipCode,
        addressLine1: shippingAddress.addressLine1,
        addressLine2: shippingAddress.addressLine2
      },
      orderedMarchendise: cart.items.map(item => ({
        productId: item.productId,
        quantity: item.cartQuantity,
        variationId: item.variationId || null
      }))
    };
  };

  // Stripe payment handler
  const handleStripeCheckout = async () => {
    if (!elements || !stripe) return;
    if (!shippingAddress.country || !shippingAddress.state) return;

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    try {
      const res = await getClientSecretKey(createCheckoutObject());
      const { error, paymentIntent } = await stripe.confirmCardPayment(res.client_secret, {
        payment_method: {
          card: cardElement,
          billing_details: { email: contactInfo.email || "test@example.com" },
        },
      });

      if (error) {
        console.error(error.message);
      } else if (paymentIntent?.status === "succeeded") {
        console.log("✅ Payment successful!", { orderId: res.order_id });
        navigate(`/thank-you?orderId=${res.order_id}&amount=${res.amount}&currency=${res.currency}`)
        // navigate to thank you page
      }
    } catch (error) {
      addNotification("error","","something went wrong...")
      console.error("Payment failed:", error);
    }
  };

  // Card validation handler
  const handleCardChange = (event: any) => {
    if (event.error) {
      setErrors(prev => ({ ...prev, cardNotValid: event.error.message }));
    } else {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.cardNotValid;
        return newErrors;
      });
    }
  };

  // Location change handlers
  const handleCountryChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCountryId = toNumberOrNull(e.target.value);
    if (!newCountryId) return;

    setSelectedCountryId(newCountryId);
    setSelectedStateId(null);
    setSelectedCityId(null);
    setAvailableShippingMethods(null);
    setSelectedShippingMethod(null);

    const countryObj = countries.find(c => c.id === newCountryId) ?? null;
    setShippingAddress(prev => ({ ...prev, country: countryObj, state: null, city: null }));

    const statesData = await getStatesByCountry(newCountryId);
    setStates(statesData);
  };

  const handleStateChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStateId = toNumberOrNull(e.target.value);
    if (!newStateId || !selectedCountryId) return;

    setSelectedStateId(newStateId);
    setSelectedCityId(null);
    setAvailableShippingMethods(null);
    setSelectedShippingMethod(null);

    const stateObj = states.find(s => s.id === newStateId) ?? null;
    setShippingAddress(prev => ({ ...prev, state: stateObj, city: null }));

    // const citiesData = await getCities(selectedCountryId, newStateId);
    // setCities(citiesData);

    if (shippingAddress.zipCode.length > 4) {
      await loadShippingMethods(selectedCountryId, newStateId, shippingAddress.zipCode);
    }
  };

  const loadShippingMethods = async (countryId: number, stateId: number, zipCode: string) => {
    setIsLoadingShippingServices(true);
    try {
      const data = await getCheckoutShippingServices(countryId, stateId, zipCode);
      setAvailableShippingMethods(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load shipping methods:", error);
      setAvailableShippingMethods([]);
    } finally {
      setIsLoadingShippingServices(false);
    }
  };

  const handleZipCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const zipCode = e.target.value;
    setShippingAddress(prev => ({ ...prev, zipCode }));

    if (zipCode.length > 4 && selectedCountryId && selectedStateId) {
      loadShippingMethods(selectedCountryId, selectedStateId, zipCode);
    }
  };

  // Form change handlers
  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setContactInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleShippingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setShippingAddress(prev => ({ ...prev, [name]: value }));
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newCity = e.target.value;
    setShippingAddress(prev => ({ ...prev, city: newCity }));
    
  };

  const handleShippingMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!availableShippingMethods) return;
    const method = availableShippingMethods.find(m => m.service_id === e.target.value) || null;
    setSelectedShippingMethod(method);
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setSelectedPaymentMethod(method);
  };

  const handleBlur = (fieldName: string) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
  };

  // Check if payment should be disabled
  const isPaymentDisabled = !isFormComplete() || 
    !availableShippingMethods || 
    availableShippingMethods.length === 0 || 
    !selectedShippingMethod ||
    !selectedPaymentMethod ||
    (selectedPaymentMethod === "credit-card" && errors.cardNotValid);

  const handlePlaceOrder = () => {
    if (selectedPaymentMethod === "paypal") {
      // PayPal handles its own flow
      return;
    }
    if (selectedPaymentMethod === "credit-card") {
      handleStripeCheckout();
    }
    if( selectedPaymentMethod === "cod"){
      placeCODOrder(createCheckoutObject()).then(res=>{
        navigate(`/thank-you?orderId=${res.order_id}&amount=${res.amount}&currency=${res.currency}`)
      }).catch(err=>{
        addNotification("error","","something went wrong...")
      })
    }
    // For COD, you might want to handle differently
  };
  if(!cart.items || cart.items.length===0){
      console.log("empty cart")
      
    return (
      <>
      <div>
        {/* xxx */}
      </div>
        <NavBar  currentPage="checkout"/>
        <EmptyCartPage />
      </>
        )
  }
  return (
    <>
      
      <NavBar  currentPage="checkout"/>
      <div className="min-h-screen bg-gray-100 py-8">
        <div className="container mx-auto px-4 max-w-7xl">
          <StepIndicator currentStep={currentStep} />
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column - Form */}
            <div className="flex-1">
              <ContactForm
                contactInfo={contactInfo}
                onChange={handleContactChange}
                errors={errors}
                touched={touched}
                onBlur={handleBlur}
              />

              <AddressForm
                countries={countries}
                states={states}
                cities={cities}
                selectedCountryId={selectedCountryId}
                selectedStateId={selectedStateId}
                selectedCityId={selectedCityId}
                shippingAddress={shippingAddress}
                onCountryChange={handleCountryChange}
                onStateChange={handleStateChange}
                onCityChange={handleCityChange}
                onShippingChange={handleShippingChange}
                onZipCodeChange={handleZipCodeChange}
                errors={errors}
                touched={touched}
                onBlur={handleBlur}
              />

              <ShippingMethods
                availableShippingMethods={availableShippingMethods}
                isLoadingShippingServices={isLoadingShippingServices}
                selectedShippingMethod={selectedShippingMethod}
                onShippingMethodChange={handleShippingMethodChange}
                errors={errors}
                touched={touched}
                onBlur={handleBlur}
              />

              <PaymentMethods
                selectedPaymentMethod={selectedPaymentMethod}
                onPaymentMethodChange={handlePaymentMethodChange}
                errors={errors}
                touched={touched}
                onBlur={handleBlur}
                onCardChange={handleCardChange}
                paymentMethodsStatus={paymentMethodsStatus}
                isFormComplete={isFormComplete()}
                isShippingSelected={isShippingSelected}
              />
            </div>

            {/* Right Column - Sticky Summary */}
            <div className="lg:w-96">
              <CheckoutSummary 
                selectedShippingMethod={selectedShippingMethod}
                //@ts-ignore
                isPaymentDisabled={isPaymentDisabled}
                onPlaceOrder={handlePlaceOrder}
                selectedPaymentMethod={selectedPaymentMethod}
                isFormComplete={isFormComplete()}
                createCheckoutObject={createCheckoutObject}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const CheckoutPage = () => {
  const [stripePromise, setStripePromise] = useState<any>(null);
  const [isStripeEnabled, setIsStripeEnabled] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<{stripe: boolean;paypal: boolean;cash_on_delivery: boolean;}>();
  const cart = useCart();
  useEffect(() => {
    const initializePaymentMethods = async () => {
      try {
        const paymentStatusLoaded = await getPaymentMethodsStatus();
        setPaymentStatus(paymentStatusLoaded)
        setIsStripeEnabled(paymentStatusLoaded.stripe);
        
        // Only load Stripe if it's enabled
        if (paymentStatusLoaded.stripe) {
          const publicKey = await getPaymentPublicKey("stripe");
          setStripePromise(loadStripe(publicKey));
        }
      } catch (error) {
        console.error("Failed to initialize payment methods:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializePaymentMethods();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <ProgressSpinner />
      </div>
    );
  }

  // If Stripe is enabled, wrap with Elements provider
  if(paymentStatus && paymentStatus.stripe){
    // if (isStripeEnabled) {    
      return (
        <Elements stripe={stripePromise}>
          <ProfessionalCheckoutPage />
          <MyFooter/>
        </Elements>
      );
    }
    
    

  // If Stripe is disabled, render without Elements wrapper
  return(
  <>
  
   <Elements stripe={stripePromise}>
          <ProfessionalCheckoutPage />
    </Elements>; 
  </>)
  
};

export default CheckoutPage;

// Helper function
const toNumberOrNull = (val: string): number | null => {
  if (val === "" || val == null) return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
};