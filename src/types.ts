export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  defaultCity: string;
  defaultPincode: string;
  defaultAddress: string;
  jarBalance: number;
  createdAt: string;
}

export interface CityInfo {
  id?: number;
  name: string;
  state: string;
  samplePincode: string;
  hub: string;
  etaHours: string;
  prefix: string;
  isActive?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  brandLine: string;
  packSize: string;
  volumeMl: number;
  mrp: number;
  price: number;
  subscriptionPrice: number;
  jarDeposit: number;
  isReturnableJar: boolean;
  subscribable: boolean;
  bestseller: boolean;
  badge: string;
  image: string;
  tds: string;
  ph: string;
  minerals: string[];
  description: string;
  stockQty?: number;
  isActive?: boolean;
}

export interface PurificationStep {
  step: number;
  title: string;
  detail: string;
  metric: string;
}

export interface JournalArticle {
  id: string;
  tag: string;
  readTime: string;
  date: string;
  title: string;
  excerpt: string;
  content: string;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  pincode: string;
  city?: string;
  state?: string;
  hub?: string;
  eta?: string;
  freeDeliveryThreshold?: number;
  sundayDelivery?: boolean;
  slots?: string[];
  message: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  isSubscription: boolean;
}

export interface OrderRecord {
  id: string;
  userId?: number;
  customerName: string;
  phone: string;
  email?: string;
  city: string;
  pincode: string;
  address: string;
  deliverySlot: string;
  paymentMethod: string;
  paymentStatus?: string;
  upiReference?: string;
  orderStatus?: string;
  status: string;
  hub?: string;
  eta?: string;
  createdAt: string;
  items: {
    productId: string;
    name: string;
    packSize?: string;
    quantity: number;
    isSubscription?: boolean;
    unitPrice: number;
    jarDeposit: number;
  }[];
  emptyJarsReturned?: number;
  subtotal: number;
  depositTotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
}

export interface SubscriptionRecord {
  id: string;
  userId?: number;
  productId: string;
  productName: string;
  quantity: number;
  frequency: string;
  durationMonths: number;
  deliveryDays: string[];
  slot: string;
  city: string;
  pincode: string;
  address: string;
  customerName?: string;
  phone?: string;
  unitPrice: number;
  status: 'Active' | 'Paused' | 'Cancelled';
  nextDelivery: string;
  createdAt: string;
}

export interface BulkInquiryRecord {
  id: string;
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
  status: string;
  createdAt: string;
}

export interface UpiQrResponse {
  vpa: string;
  payeeName: string;
  amount: number;
  ref: string;
  upiUri: string;
  qrDataUrl: string;
}

export interface AdminOverview {
  stats: {
    totalRevenue: number;
    totalOrders: number;
    activeSubscriptions: number;
    openBulkLeads: number;
    totalCustomers: number;
  };
  orders: OrderRecord[];
  subscriptions: SubscriptionRecord[];
  bulkInquiries: BulkInquiryRecord[];
  products: Product[];
  cities: CityInfo[];
  users: UserProfile[];
}
