import React, { useState, useEffect } from 'react';
import {
  getPaypalSettings,
  updatePaypalSettings,
  createPaypalWebhook,
  getPaypalWebhooks,
  deletePaypalWebhook,
  getStripeSettings,
  updateStripeSettings,
  updatePaymentMethodsStatus,
  getPaymentMethodsStatus,
} from '../../../api';
import {
  CreateWebhookRequest,
  PaypalSettingsResponse,
  PaypalWebhook,
  StripeSettings,
  WebhooksResponse,
} from '../../../types';

// ── Demo flag: flip to false to restore full editing ──────────────────────
const DEMO_MODE = true;

interface PaymentMethod {
  id: string;
  name: string;
  enabled: boolean;
}

const PaymentComponent: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    { id: 'paypal', name: 'PayPal', enabled: true },
    { id: 'stripe', name: 'Stripe', enabled: true },
    { id: 'cod', name: 'cash on delivery', enabled: true },
  ]);

  const [paypalSettings, setPaypalSettings] = useState<PaypalSettingsResponse>({
    payment_method: 'paypal',
    settings: {
      api_base_url: '',
      client_id: '',
      secret: '',
      webhook_id: null,
    },
    updated_at: '',
    payment_method_id: 0,
    created_at: '',
  });

  const [stripeSettings, setStripeSettings] = useState<StripeSettings>({
    api_key: '',
    webhook_secret: '',
    public_key: '',
  });

  const [webhooks, setWebhooks] = useState<PaypalWebhook[]>([]);
  const [webhookDomain, setWebhookDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchPaypalSettings();
    fetchStripeSettings();
    fetchWebhooks();
    fetchPaymentMethodsStatus();
  }, []);

  // ── Demo guard: block any mutation, show a toast ──────────────────────
  const demoBlock = () => {
    setMessage('Demo mode: this configuration is read-only.');
  };

  const fetchPaypalSettings = async () => {
    try {
      const data = await getPaypalSettings();
      setPaypalSettings(data);
    } catch (error) {
      console.error('Error fetching PayPal settings:', error);
      setMessage('Error fetching PayPal settings');
    }
  };

  const fetchStripeSettings = async () => {
    try {
      const data = await getStripeSettings();
      setStripeSettings(data);
    } catch (error) {
      console.error('Error fetching Stripe settings:', error);
      setMessage('Error fetching Stripe settings');
    }
  };

  const fetchWebhooks = async () => {
    try {
      const data: WebhooksResponse = await getPaypalWebhooks();
      setWebhooks(data.webhooks || []);
    } catch (error) {
      console.error('Error fetching webhooks:', error);
      // setMessage('Error fetching webhooks');
    }
  };

  const fetchPaymentMethodsStatus = async () => {
    try {
      setLoading(true);
      const status = await getPaymentMethodsStatus();
      const methods: PaymentMethod[] = [
        { id: 'stripe', name: 'Stripe', enabled: status.stripe },
        { id: 'paypal', name: 'PayPal', enabled: status.paypal },
        { id: 'cash_on_delivery', name: 'Cash on Delivery', enabled: status.cash_on_delivery },
      ];
      setPaymentMethods(methods);
    } catch (error) {
      console.error('Failed to fetch payment methods status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentMethodToggle = async (methodId: string) => {
    if (DEMO_MODE) {
      demoBlock();
      return;
    }
    try {
      const updatedMethods = paymentMethods.map((method) =>
        method.id === methodId ? { ...method, enabled: !method.enabled } : method
      );
      const statusUpdate = {
        stripe: updatedMethods.find((m) => m.id === 'stripe')?.enabled || false,
        paypal: updatedMethods.find((m) => m.id === 'paypal')?.enabled || false,
        cash_on_delivery:
          updatedMethods.find((m) => m.id === 'cash_on_delivery')?.enabled || false,
      };
      await updatePaymentMethodsStatus(statusUpdate);
      setPaymentMethods(updatedMethods);
    } catch (error) {
      console.error('Failed to update payment method status:', error);
      await getPaymentMethodsStatus();
    }
  };

  const handlePaypalSettingsUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO_MODE) {
      demoBlock();
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const data = await updatePaypalSettings(paypalSettings.settings);
      setPaypalSettings(data);
      setMessage('PayPal settings updated successfully!');
    } catch (error) {
      setMessage('Error updating PayPal settings');
    } finally {
      setLoading(false);
    }
  };

  const handleStripeSettingsUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO_MODE) {
      demoBlock();
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const data = await updateStripeSettings(stripeSettings);
      setStripeSettings(data);
      setMessage('Stripe settings updated successfully!');
    } catch (error) {
      setMessage('Error updating Stripe settings');
    } finally {
      setLoading(false);
    }
  };

  const createWebhook = async () => {
    if (DEMO_MODE) {
      demoBlock();
      return;
    }
    if (!webhookDomain) {
      setMessage('Please enter a domain');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const requestData: CreateWebhookRequest = { domain: webhookDomain };
      const data = await createPaypalWebhook(requestData);
      setMessage(`Webhook created successfully! Webhook ID: ${data.webhook_id}`);
      setWebhookDomain('');
      fetchWebhooks();
      const updatedSettings = await getPaypalSettings();
      setPaypalSettings(updatedSettings);
    } catch (error) {
      setMessage('Error creating webhook');
    } finally {
      setLoading(false);
    }
  };

  const deleteWebhook = async (webhookId: string) => {
    if (DEMO_MODE) {
      demoBlock();
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      await deletePaypalWebhook();
      setMessage('Webhook deleted successfully!');
      fetchWebhooks();
      if (paypalSettings.settings.webhook_id === webhookId) {
        const updatedSettings = await getPaypalSettings();
        setPaypalSettings(updatedSettings);
      }
    } catch (error) {
      setMessage('Error deleting webhook');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    'Payment Methods',
    'PayPal Configuration',
    'Stripe Configuration',
    'PayPal Webhooks',
  ];

  // Shared disabled styling
  const inputCls =
    'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ' +
    (DEMO_MODE ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : '');

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Payment Settings</h1>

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
              You're viewing payment settings in demo mode. Fields cannot be edited and
              settings cannot be saved.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab, index) => (
            <button
              key={tab}
              onClick={() => setActiveTab(index)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === index
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Message Display */}
      {message && (
        <div
          className={`mt-4 p-3 rounded ${
            message.includes('Error')
              ? 'bg-red-100 text-red-700'
              : message.includes('Demo mode')
              ? 'bg-amber-100 text-amber-800'
              : 'bg-green-100 text-green-700'
          }`}
        >
          {message}
        </div>
      )}

      {/* Tab Content */}
      <div className="mt-6">
        {/* ── Payment Methods Tab ─────────────────────────────────────── */}
        {activeTab === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-700">Manage Payment Methods</h2>
            <p className="text-gray-600">Enable or disable payment methods for your store.</p>
            <div className="space-y-3">
              {paymentMethods.map((method) => (
                <div
                  key={method.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div>
                    <h3 className="font-medium text-gray-800">{method.name}</h3>
                  </div>
                  <button
                    onClick={() => handlePaymentMethodToggle(method.id)}
                    disabled={DEMO_MODE}
                    aria-disabled={DEMO_MODE}
                    title={DEMO_MODE ? 'Disabled in demo mode' : undefined}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full ${
                      method.enabled ? 'bg-blue-600' : 'bg-gray-200'
                    } ${DEMO_MODE ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                        method.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── PayPal Configuration Tab ────────────────────────────────── */}
        {activeTab === 1 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-700">PayPal Configuration</h2>

            <form onSubmit={handlePaypalSettingsUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Base URL
                </label>
                <input
                  type="text"
                  disabled={DEMO_MODE}
                  value={paypalSettings.settings.api_base_url}
                  onChange={(e) =>
                    setPaypalSettings((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, api_base_url: e.target.value },
                    }))
                  }
                  className={inputCls}
                  placeholder="https://api.paypal.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Client ID
                </label>
                <input
                  type="text"
                  disabled={DEMO_MODE}
                  value={paypalSettings.settings.client_id}
                  onChange={(e) =>
                    setPaypalSettings((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, client_id: e.target.value },
                    }))
                  }
                  className={inputCls}
                  placeholder="Your PayPal Client ID"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Secret</label>
                <input
                  type="password"
                  disabled={DEMO_MODE}
                  value={paypalSettings.settings.secret}
                  onChange={(e) =>
                    setPaypalSettings((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, secret: e.target.value },
                    }))
                  }
                  className={inputCls}
                  placeholder="Your PayPal Secret"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Webhook ID
                </label>
                <input
                  type="text"
                  disabled={DEMO_MODE}
                  value={paypalSettings.settings.webhook_id || ''}
                  onChange={(e) =>
                    setPaypalSettings((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, webhook_id: e.target.value },
                    }))
                  }
                  className={inputCls}
                  placeholder="Webhook ID"
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">
                  Webhook ID is automatically set when you create a webhook in the PayPal
                  Webhooks tab
                </p>
              </div>

              <div className="bg-gray-50 p-3 rounded">
                <p className="text-sm text-gray-600">
                  <strong>Last Updated:</strong>{' '}
                  {paypalSettings.updated_at
                    ? new Date(paypalSettings.updated_at).toLocaleString()
                    : 'Never'}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Created:</strong>{' '}
                  {paypalSettings.created_at
                    ? new Date(paypalSettings.created_at).toLocaleString()
                    : 'Never'}
                </p>
              </div>

              {!DEMO_MODE && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update PayPal Settings'}
                </button>
              )}
            </form>
          </div>
        )}

        {/* ── Stripe Configuration Tab ────────────────────────────────── */}
        {activeTab === 2 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-700">Stripe Configuration</h2>

            <form onSubmit={handleStripeSettingsUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Secret
                </label>
                <input
                  type="password"
                  disabled={DEMO_MODE}
                  value={stripeSettings.api_key}
                  onChange={(e) =>
                    setStripeSettings((prev) => ({ ...prev, api_key: e.target.value }))
                  }
                  className={inputCls}
                  placeholder="sk_live_..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Public key
                </label>
                <input
                  type="text"
                  disabled={DEMO_MODE}
                  value={stripeSettings.public_key}
                  onChange={(e) =>
                    setStripeSettings((prev) => ({ ...prev, public_key: e.target.value }))
                  }
                  className={inputCls}
                  placeholder="pk_live_..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Webhook Secret
                </label>
                <input
                  type="password"
                  disabled={DEMO_MODE}
                  value={stripeSettings.webhook_secret}
                  onChange={(e) =>
                    setStripeSettings((prev) => ({
                      ...prev,
                      webhook_secret: e.target.value,
                    }))
                  }
                  className={inputCls}
                  placeholder="whsec_..."
                />
              </div>

              {!DEMO_MODE && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update Stripe Settings'}
                </button>
              )}
            </form>
          </div>
        )}

        {/* ── PayPal Webhooks Tab ─────────────────────────────────────── */}
        {activeTab === 3 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-700">
              PayPal Webhook Management
            </h2>

            {/* Create Webhook */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-medium text-gray-800 mb-3">Create New PayPal Webhook</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Domain
                  </label>
                  <input
                    type="text"
                    disabled={DEMO_MODE}
                    value={webhookDomain}
                    onChange={(e) => setWebhookDomain(e.target.value)}
                    placeholder="https://yourdomain.com"
                    className={inputCls}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Example: https://382b16990341.ngrok-free.app
                  </p>
                </div>
                {!DEMO_MODE && (
                  <button
                    onClick={createWebhook}
                    disabled={loading}
                    className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                  >
                    {loading ? 'Creating...' : 'Create PayPal Webhook'}
                  </button>
                )}
              </div>
            </div>

            {/* Webhooks List */}
            <div>
              <h3 className="font-medium text-gray-800 mb-3">Existing PayPal Webhooks</h3>
              {webhooks.length === 0 ? (
                <p className="text-gray-500">No PayPal webhooks configured</p>
              ) : (
                <div className="space-y-4">
                  {webhooks.map((webhook) => (
                    <div key={webhook.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <p className="font-medium text-gray-800">
                            Webhook ID:{' '}
                            <span className="font-mono text-sm">{webhook.id}</span>
                            {paypalSettings.settings.webhook_id === webhook.id && (
                              <span className="ml-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                                Active
                              </span>
                            )}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            URL: <span className="font-mono">{webhook.url}</span>
                          </p>
                        </div>
                        {!DEMO_MODE && (
                          <button
                            onClick={() => deleteWebhook(webhook.id)}
                            disabled={loading}
                            className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 ml-4"
                          >
                            Delete
                          </button>
                        )}
                      </div>

                      <div className="mt-3">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Event Types:
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {webhook.event_types.map((event, index) => (
                            <div key={index} className="bg-blue-50 p-2 rounded">
                              <p className="text-xs font-medium text-blue-800">
                                {event.name}
                              </p>
                              <p className="text-xs text-blue-600">{event.description}</p>
                              <span
                                className={`text-xs px-1 rounded ${
                                  event.status === 'ENABLED'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {event.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {webhook.links && webhook.links.length > 0 && (
                        <div className="mt-3">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Links:</h4>
                          <div className="space-y-1">
                            {webhook.links.map((link, index) => (
                              <div key={index} className="flex items-center text-xs">
                                <span className="font-medium text-gray-600 w-16">
                                  {link.rel}:
                                </span>
                                <span className="font-mono text-gray-500 flex-1">
                                  {link.href}
                                </span>
                                <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs ml-2">
                                  {link.method}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentComponent;