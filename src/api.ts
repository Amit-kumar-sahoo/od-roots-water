import type {
  AdminOverview,
  BulkInquiryRecord,
  CityInfo,
  JournalArticle,
  OrderRecord,
  Product,
  PurificationStep,
  ServiceabilityResult,
  SubscriptionRecord,
  UpiQrResponse,
  UserProfile,
} from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Request failed');
  }
  return data as T;
}

export const api = {
  // Auth
  me: () => request<{ user: UserProfile | null }>('/api/auth/me'),

  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    defaultCity?: string;
    defaultPincode?: string;
    defaultAddress?: string;
  }) =>
    request<{ user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    request<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  forgotPassword: (identifier: string) =>
    request<{
      ok: boolean;
      emailSent: boolean;
      smtpConfigured?: boolean;
      devPreviewCode?: string;
      message: string;
    }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  resetPassword: (payload: { identifier: string; code: string; newPassword: string }) =>
    request<{ ok: boolean; user: UserProfile }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Catalog & Serviceability
  getCatalog: () =>
    request<{
      cities: CityInfo[];
      products: Product[];
      purificationSteps: PurificationStep[];
      articles: JournalArticle[];
    }>('/api/catalog'),

  checkServiceability: (pincode: string, city?: string) =>
    request<ServiceabilityResult>(
      `/api/serviceability?pincode=${encodeURIComponent(pincode)}&city=${encodeURIComponent(city || '')}`
    ),

  getUpiQr: (amount: number, ref?: string) =>
    request<UpiQrResponse>(
      `/api/payment/upi-qr?amount=${encodeURIComponent(amount)}&ref=${encodeURIComponent(ref || '')}`
    ),

  getInvoicePdfUrl: (orderId: string) =>
    `/api/orders/${encodeURIComponent(orderId)}/invoice.pdf`,

  // Orders & Subscriptions
  getOrders: () =>
    request<{ orders: OrderRecord[]; jarBalance: number }>('/api/orders'),

  createOrder: (payload: {
    customerName: string;
    phone: string;
    email?: string;
    city: string;
    pincode: string;
    address: string;
    deliverySlot: string;
    paymentMethod: string;
    upiReference?: string;
    emptyJarsReturned: number;
    couponCode?: string;
    items: { productId: string; quantity: number; isSubscription: boolean }[];
  }) =>
    request<{ order: OrderRecord; jarBalance: number }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSubscriptions: () =>
    request<{ subscriptions: SubscriptionRecord[] }>('/api/subscriptions'),

  createSubscription: (payload: {
    productId: string;
    quantity: number;
    frequency: string;
    durationMonths: number;
    deliveryDays: string[];
    slot: string;
    city: string;
    pincode: string;
    address: string;
    customerName: string;
    phone: string;
  }) =>
    request<{ subscription: SubscriptionRecord }>('/api/subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSubscription: (
    id: string,
    payload: Partial<Pick<SubscriptionRecord, 'status' | 'nextDelivery' | 'slot' | 'quantity'>>
  ) =>
    request<{ subscription: SubscriptionRecord }>(`/api/subscriptions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createBulkInquiry: (payload: {
    inquiryType: string;
    companyName: string;
    contactName: string;
    phone: string;
    email: string;
    city: string;
    monthlyCases: number;
    bottleSize: string;
    customBranding: boolean;
    notes: string;
  }) =>
    request<{ inquiry: BulkInquiryRecord }>('/api/bulk-inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  scheduleJarReturn: (payload: {
    jarCount: number;
    address: string;
    phone: string;
    pickupSlot: string;
  }) =>
    request<{ jarReturn: { id: string; estimatedRefund: number }; jarBalance: number }>(
      '/api/jar-returns',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  subscribeNewsletter: (email: string) =>
    request<{ subscribed: boolean; email: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  // Admin Dashboard
  getAdminOverview: () => request<AdminOverview>('/api/admin/overview'),

  updateAdminOrder: (
    id: string,
    payload: { orderStatus?: string; paymentStatus?: string }
  ) =>
    request<{ order: OrderRecord }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAdminProduct: (
    id: string,
    payload: Partial<Pick<Product, 'price' | 'mrp' | 'subscriptionPrice' | 'stockQty' | 'isActive' | 'badge'>>
  ) =>
    request<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  addAdminCity: (payload: {
    name: string;
    state: string;
    samplePincode: string;
    hub: string;
    etaHours: string;
    prefix: string;
  }) =>
    request<{ city: CityInfo }>('/api/admin/cities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleAdminCity: (id: number, isActive: boolean) =>
    request<{ city: CityInfo }>(`/api/admin/cities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  updateAdminBulkInquiry: (id: string, status: string) =>
    request<{ inquiry: BulkInquiryRecord }>(`/api/admin/bulk-inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateAdminUserRole: (id: number, role: 'admin' | 'customer') =>
    request<{ user: UserProfile }>(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  resetAdminUserPassword: (id: number, newPassword: string) =>
    request<{ ok: boolean; email: string }>(`/api/admin/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),
};
