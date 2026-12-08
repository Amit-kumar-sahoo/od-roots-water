import React, { useState } from 'react';
import {
  MapPin,
  Search,
  ShoppingCart,
  User,
  Phone,
  Mail,
  ChevronDown,
  Menu,
  X,
  Droplets,
  PackageCheck,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import type { CityInfo, UserProfile } from '../types';

interface HeaderProps {
  user: UserProfile | null;
  selectedCity: CityInfo;
  pincode: string;
  cities: CityInfo[];
  cartCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenLocationModal: () => void;
  onOpenCart: () => void;
  onOpenAccount: (tab?: 'orders' | 'subscriptions' | 'jars') => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onNavigateSection: (id: string, category?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  selectedCity,
  pincode,
  cartCount,
  searchQuery,
  onSearchChange,
  onOpenLocationModal,
  onOpenCart,
  onOpenAccount,
  onOpenAuth,
  onOpenAdmin,
  onLogout,
  onNavigateSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);

  const productCategories = [
    { label: 'All Products', cat: 'All' },
    { label: '20L Water Jars', cat: '20L Jars' },
    { label: 'Packaged Mineral Water (200ml–5L)', cat: 'Mineral Water' },
    { label: 'Natural Spring Glass', cat: 'Spring Water' },
    { label: 'Club Soda & Mixers', cat: 'Soda & Mixers' },
    { label: 'Flavored Fizz (Limon & Jeera)', cat: 'Flavored Fizz' },
    { label: 'Custom Branded Packaging', cat: 'Custom Packaging' },
    { label: 'Dispensers & Pumps', cat: 'Accessories' },
  ];

  const handleNav = (id: string, cat?: string) => {
    setMobileMenuOpen(false);
    setShopDropdownOpen(false);
    onNavigateSection(id, cat);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-sm">
      {/* Top Utility Bar */}
      <div className="bg-[#0F292E] text-white text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium text-teal-200 transition hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-[#00D2B8]" />
              <span>
                Delivering to: <strong className="text-white">{selectedCity.name}</strong> ({pincode})
              </span>
              <ChevronDown className="h-3 w-3" />
            </button>
            <span className="hidden md:inline-flex items-center gap-1.5 text-slate-300">
              <PackageCheck className="h-3.5 w-3.5 text-[#00D2B8]" />
              Free doorstep delivery above ₹199 • Mon–Sat
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-200">
            <a
              href="tel:18001207668"
              className="hidden sm:inline-flex items-center gap-1 hover:text-[#00D2B8]"
            >
              <Phone className="h-3 w-3" /> 1800-120-ROOT (7668)
            </a>
            <a
              href="mailto:care@odroots.in"
              className="hidden lg:inline-flex items-center gap-1 hover:text-[#00D2B8]"
            >
              <Mail className="h-3 w-3" /> care@odroots.in
            </a>
            <button
              type="button"
              onClick={() => (user ? onOpenAccount('orders') : onOpenAuth('login'))}
              className="font-medium text-teal-200 hover:text-white cursor-pointer"
            >
              Track Order
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNav('hero')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#00A896] to-[#007A6E] text-white shadow-md shadow-teal-500/20">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="font-display text-xl font-extrabold tracking-tight text-[#0F292E] leading-none">
                Od <span className="text-[#00A896]">Roots</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 mt-0.5">
                Rooted in Purity
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-5 text-sm font-semibold text-slate-700">
            <button type="button" onClick={() => handleNav('hero')} className="hover:text-[#00A896] transition cursor-pointer">
              Home
            </button>

            <div
              className="relative"
              onMouseEnter={() => setShopDropdownOpen(true)}
              onMouseLeave={() => setShopDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => handleNav('products', 'All')}
                className="flex items-center gap-1 hover:text-[#00A896] transition py-2 cursor-pointer"
              >
                Shop Products <ChevronDown className="h-4 w-4" />
              </button>
              {shopDropdownOpen && (
                <div className="absolute left-0 top-full w-72 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
                  {productCategories.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNav('products', item.cat)}
                      className="block w-full rounded-xl px-3.5 py-2 text-left text-sm font-medium text-slate-700 hover:bg-[#E6F7F5] hover:text-[#008577] cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" onClick={() => handleNav('subscriptions')} className="hover:text-[#00A896] transition cursor-pointer">
              Subscriptions
            </button>
            <button type="button" onClick={() => handleNav('promise-of-10')} className="hover:text-[#00A896] transition cursor-pointer">
              Promise of 10
            </button>
            <button type="button" onClick={() => handleNav('bulk-packaging')} className="hover:text-[#00A896] transition cursor-pointer">
              Bulk & Custom
            </button>
            <button type="button" onClick={() => handleNav('greener-promise')} className="hover:text-[#00A896] transition cursor-pointer">
              Greener Promise
            </button>
          </nav>

          {/* Search + Auth + Admin + Cart */}
          <div className="flex items-center gap-2">
            <div className="relative hidden lg:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (e.target.value.trim()) {
                    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                placeholder="Search bottles, 20L jar..."
                className="w-44 rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-[#00A896] focus:bg-white"
              />
            </div>

            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F292E] px-3.5 py-2 text-xs font-bold text-[#00D2B8] hover:bg-slate-800 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAccount('orders')}
                  className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#00A896] hover:text-[#00A896] cursor-pointer"
                >
                  <User className="h-3.5 w-3.5 text-[#00A896]" />
                  <span className="hidden sm:inline max-w-24 truncate">
                    {user.fullName.split(' ')[0]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Log Out"
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-[#00A896] hover:text-[#00A896] cursor-pointer"
              >
                <User className="h-3.5 w-3.5" />
                <span>Login / Register</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-1.5 rounded-full bg-[#00A896] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-teal-600/20 transition hover:bg-[#008577] cursor-pointer"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0F292E] px-1.5 text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 xl:hidden cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 xl:hidden">
            <div className="mb-3 lg:hidden">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search bottles, jars, soda..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#00A896]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm font-semibold text-slate-700">
              <button type="button" onClick={() => handleNav('hero')} className="rounded-lg p-2 text-left hover:bg-[#E6F7F5]">Home</button>
              <button type="button" onClick={() => handleNav('products', 'All')} className="rounded-lg p-2 text-left hover:bg-[#E6F7F5]">Shop Products</button>
              <button type="button" onClick={() => handleNav('subscriptions')} className="rounded-lg p-2 text-left hover:bg-[#E6F7F5]">Subscriptions</button>
              <button type="button" onClick={() => handleNav('promise-of-10')} className="rounded-lg p-2 text-left hover:bg-[#E6F7F5]">Promise of 10</button>
              <button type="button" onClick={() => handleNav('bulk-packaging')} className="rounded-lg p-2 text-left hover:bg-[#E6F7F5]">Bulk & Custom</button>
              <button type="button" onClick={() => handleNav('greener-promise')} className="rounded-lg p-2 text-left hover:bg-[#E6F7F5]">Greener Promise</button>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="col-span-2 mt-1 flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" /> Logout ({user.fullName.split(' ')[0]})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('login');
                  }}
                  className="col-span-2 mt-1 rounded-xl bg-[#00A896] p-2.5 text-center text-white cursor-pointer"
                >
                  Login / Register
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
