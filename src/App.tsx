import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AuthModal } from './components/AuthModal';
import { BulkCustomSection } from './components/BulkCustomSection';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { GreenerAndNewsSection } from './components/GreenerAndNewsSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AccountModal, LocationModal } from './components/LocationAndAccountModals';
import { ProductCatalog } from './components/ProductCatalog';
import { QualityPromiseSection } from './components/QualityPromiseSection';
import { SubscriptionSection } from './components/SubscriptionSection';
import type {
  CartItem,
  CityInfo,
  JournalArticle,
  OrderRecord,
  Product,
  PurificationStep,
  ServiceabilityResult,
  SubscriptionRecord,
  UserProfile,
} from './types';

const FALLBACK_CITY: CityInfo = {
  name: 'Bhubaneswar',
  state: 'Odisha',
  samplePincode: '751001',
  hub: 'Patia & Rasulgarh Bottling Hub',
  etaHours: '2–4 hrs',
  prefix: '751',
};

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cities, setCities] = useState<CityInfo[]>([FALLBACK_CITY]);
  const [products, setProducts] = useState<Product[]>([]);
  const [purificationSteps, setPurificationSteps] = useState<PurificationStep[]>([]);
  const [articles, setArticles] = useState<JournalArticle[]>([]);
  const [selectedCity, setSelectedCity] = useState<CityInfo>(FALLBACK_CITY);
  const [pincode, setPincode] = useState('751001');
  const [serviceInfo, setServiceInfo] = useState<ServiceabilityResult | null>(null);

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('odroots_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'orders' | 'subscriptions' | 'jars'>('orders');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [adminOpen, setAdminOpen] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [jarBalance, setJarBalance] = useState(0);

  useEffect(() => {
    localStorage.setItem('odroots_cart', JSON.stringify(cart));
  }, [cart]);

  const loadCatalog = useCallback(async () => {
    const catData = await api.getCatalog();
    if (catData.cities.length > 0) {
      setCities(catData.cities);
      setSelectedCity((prev) => catData.cities.find((c) => c.name === prev.name) || catData.cities[0]);
    }
    setProducts(catData.products);
    setPurificationSteps(catData.purificationSteps);
    setArticles(catData.articles);
  }, []);

  const loadUserAccountData = useCallback(async (loggedInUser: UserProfile | null) => {
    if (!loggedInUser) {
      setOrders([]);
      setSubscriptions([]);
      setJarBalance(0);
      return;
    }
    const [ordData, subData] = await Promise.all([
      api.getOrders(),
      api.getSubscriptions(),
    ]);
    setOrders(ordData.orders);
    setJarBalance(ordData.jarBalance);
    setSubscriptions(subData.subscriptions);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const [, meData, srvData] = await Promise.all([
          loadCatalog(),
          api.me(),
          api.checkServiceability('751001', 'Bhubaneswar'),
        ]);
        setServiceInfo(srvData);
        setUser(meData.user);
        if (meData.user) {
          await loadUserAccountData(meData.user);
        }
      } catch (err) {
        console.error('Failed to load Od Roots storefront data:', err);
      }
    }
    init();
  }, [loadCatalog, loadUserAccountData]);

  const handleAuthenticated = async (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    await loadUserAccountData(loggedInUser);
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setOrders([]);
    setSubscriptions([]);
    setJarBalance(0);
    setAdminOpen(false);
    setAccountModalOpen(false);
  };

  const handleCheckPincode = async (pin: string) => {
    const res = await api.checkServiceability(pin, selectedCity.name);
    setServiceInfo(res);
    setPincode(res.pincode);
    if (res.city) {
      const matched = cities.find((c) => c.name === res.city);
      if (matched) setSelectedCity(matched);
    }
  };

  const handleSelectLocation = async (city: CityInfo, pin: string) => {
    const res = await api.checkServiceability(pin, city.name);
    setSelectedCity(city);
    setPincode(res.pincode);
    setServiceInfo(res);
  };

  const handleAddToCart = (product: Product, quantity: number, isSubscription: boolean) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.isSubscription === isSubscription
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { product, quantity, isSubscription }];
    });
  };

  const handleUpdateQty = (productId: string, isSubscription: boolean, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.isSubscription === isSubscription
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, isSubscription: boolean) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.product.id === productId && item.isSubscription === isSubscription)
      )
    );
  };

  const handleNavigateSection = (id: string, category?: string) => {
    if (category) setActiveCategory(category);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        user={user}
        selectedCity={selectedCity}
        pincode={pincode}
        cities={cities}
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenLocationModal={() => setLocationModalOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenAccount={(tab = 'orders') => {
          setAccountTab(tab);
          setAccountModalOpen(true);
        }}
        onOpenAuth={openAuth}
        onOpenAdmin={() => setAdminOpen(true)}
        onLogout={handleLogout}
        onNavigateSection={handleNavigateSection}
      />

      <main className="flex-1">
        <HeroSection
          pincode={pincode}
          serviceInfo={serviceInfo}
          onCheckPincode={handleCheckPincode}
          onNavigateSection={handleNavigateSection}
        />

        <ProductCatalog
          products={products}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          onCategoryChange={setActiveCategory}
          onAddToCart={handleAddToCart}
        />

        <SubscriptionSection
          user={user}
          products={products}
          selectedCity={selectedCity}
          pincode={pincode}
          onRequireAuth={() => openAuth('login')}
          onSubscriptionCreated={(sub) => setSubscriptions((prev) => [sub, ...prev])}
        />

        <QualityPromiseSection steps={purificationSteps} />

        <BulkCustomSection selectedCity={selectedCity} />

        <GreenerAndNewsSection
          user={user}
          articles={articles}
          jarBalance={jarBalance}
          onRequireAuth={() => openAuth('login')}
          onJarReturned={(bal) => setJarBalance(bal)}
        />
      </main>

      <Footer onNavigateSection={handleNavigateSection} />

      <CartDrawer
        open={cartOpen}
        user={user}
        items={cart}
        selectedCity={selectedCity}
        pincode={pincode}
        onClose={() => setCartOpen(false)}
        onRequireAuth={() => openAuth('login')}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCreated={(order, newJarBalance) => {
          setOrders((prev) => [order, ...prev]);
          setJarBalance(newJarBalance);
        }}
      />

      <LocationModal
        open={locationModalOpen}
        cities={cities}
        selectedCity={selectedCity}
        pincode={pincode}
        onClose={() => setLocationModalOpen(false)}
        onSelectLocation={handleSelectLocation}
      />

      <AccountModal
        open={accountModalOpen}
        user={user}
        initialTab={accountTab}
        orders={orders}
        subscriptions={subscriptions}
        jarBalance={jarBalance}
        onClose={() => setAccountModalOpen(false)}
        onLogout={handleLogout}
        onSubscriptionUpdated={(updated) =>
          setSubscriptions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
        }
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        selectedCity={selectedCity}
        pincode={pincode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <AdminDashboardModal
        open={adminOpen}
        currentUserId={user?.id}
        onClose={() => setAdminOpen(false)}
        onCatalogUpdated={loadCatalog}
      />
    </div>
  );
}

export default App;
