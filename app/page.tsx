'use client';

import React, { useState, useEffect } from 'react';
import { Category, Product, CartItem, OrderType, Order } from '@/lib/types';
import { ModalitySelector } from '@/components/ModalitySelector';
import { ProductCard } from '@/components/ProductCard';
import { ProductModal } from '@/components/ProductModal';
import { CartDrawer } from '@/components/CartDrawer';
import { OrderSuccessModal } from '@/components/OrderSuccessModal';
import {
  ShoppingBag,
  ChefHat,
  Search,
  Sparkles,
  Loader2,
  Wine,
  Fish,
  Cookie,
  Flame,
  CupSoda
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modality state
  const [orderType, setOrderType] = useState<OrderType>('PICKUP');

  // Modal & Cart state
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        if (data.success && data.categories) {
          setCategories(data.categories);
        }
      } catch (error) {
        console.error('Error loading products:', error);
      } finally {
        setLoading(false);
      }
    }
    loadCatalog();
  }, []);

  // Cart Handlers
  const handleAddToCart = (newItem: CartItem) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.id === newItem.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        const existing = updated[existingIndex];
        const newQty = existing.quantity + newItem.quantity;
        updated[existingIndex] = {
          ...existing,
          quantity: newQty,
          subtotal: Math.round(existing.unitPrice * newQty * 100) / 100,
        };
        return updated;
      }
      return [...prev, newItem];
    });
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            return {
              ...item,
              quantity: newQty,
              subtotal: Math.round(item.unitPrice * newQty * 100) / 100,
            };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id));
  };

  const cartTotalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotalPrice = cartItems.reduce((acc, item) => acc + item.subtotal, 0);

  // Category Icon helper
  const getCategoryIcon = (slug: string) => {
    switch (slug) {
      case 'bebidas-preparadas':
        return <Wine className="w-4 h-4 text-[#FACC15]" />;
      case 'ceviches':
        return <Fish className="w-4 h-4 text-[#FACC15]" />;
      case 'snacks':
        return <Cookie className="w-4 h-4 text-[#FACC15]" />;
      case 'fresas-con-crema':
        return <Flame className="w-4 h-4 text-[#FACC15]" />;
      case 'aguas-y-sodas':
        return <CupSoda className="w-4 h-4 text-[#FACC15]" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#FACC15]" />;
    }
  };

  // Filter categories and products
  const displayCategories = categories
    .filter((cat) => selectedCategorySlug === 'all' || cat.slug === selectedCategorySlug)
    .map((cat) => {
      const filtered = cat.products.filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
        );
      });
      return { ...cat, products: filtered };
    })
    .filter((cat) => cat.products.length > 0);

  const totalFilteredProducts = displayCategories.reduce(
    (acc, cat) => acc + cat.products.length,
    0
  );

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] flex flex-col pb-28">
      {/* Top Banner / Announcement in rich black + amber */}
      <div className="bg-[#0E0E11] border-b border-[#2A2A32] text-xs py-1.5 px-4 text-center font-bold tracking-wide flex items-center justify-center gap-2 text-[#D4D4D8]">
        <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
        <span>¡Bienvenidos a Donde Mely! Ceviches frescos, micheladas y snacks preparados al instante.</span>
      </div>

      {/* Main Header with Official Logo */}
      <header className="sticky top-0 z-40 bg-[#0E0E11]/95 backdrop-blur-md border-b border-[#2A2A32] shadow-xl">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between">
          {/* Logo + Brand Name */}
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border border-[#2A2A32] bg-[#0B0B0D] flex-shrink-0 shadow-md">
              <Image
                src="/menu/Logo.webp"
                alt="Logo Oficial Donde Mely"
                fill
                sizes="48px"
                className="object-contain p-0.5"
                priority
              />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white leading-none">
                Donde Mely
              </h1>
              <span className="text-[11px] font-bold text-[#FACC15] tracking-wide block mt-0.5">
                Cevichería, Micheladas & Snacks
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <Link
              href="/cocina"
              className="inline-flex items-center gap-1.5 text-xs font-black text-[#D4D4D8] hover:text-white bg-[#151519] hover:bg-[#1B1B20] border border-[#2A2A32] px-3 py-2 rounded-xl transition-all"
            >
              <ChefHat className="w-4 h-4 text-[#FACC15]" />
              <span className="hidden sm:inline">Panel Cocina</span>
            </Link>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0B0D] shadow-lg shadow-[#FACC15]/15 transition-all active:scale-95 flex items-center justify-center font-black"
              aria-label="Abrir pedido"
            >
              <ShoppingBag className="w-5 h-5 stroke-[2.5]" />
              {cartTotalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#0B0B0D] text-[#FACC15] text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#FACC15] shadow">
                  {cartTotalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Modality Selector Bar */}
      <div className="bg-[#0E0E11] border-b border-[#2A2A32]">
        <ModalitySelector
          currentType={orderType}
          onChange={(newType) => setOrderType(newType)}
        />
      </div>

      {/* Hero Gastronomic Banner */}
      <section className="max-w-6xl mx-auto px-4 pt-4 pb-2 w-full">
        <div className="bg-gradient-to-r from-[#151519] via-[#1B1B20] to-[#0E0E11] border border-[#2A2A32] text-white rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden">
          <div className="relative z-10 max-w-xl">
            <span className="text-[10px] uppercase font-black tracking-widest text-[#FACC15] bg-[#0B0B0D] border border-[#FACC15]/30 px-2.5 py-1 rounded-full inline-block mb-2">
              Menú Digital Oficial
            </span>
            <h2 className="text-xl sm:text-2xl font-black leading-tight text-white">
              Auténtico Sabor del Mar & Preparaciones Exclusivas
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1.5 leading-relaxed">
              Selecciona tu modalidad, personaliza tus platillos y envía tu comanda en tiempo real directo a nuestra cocina.
            </p>
          </div>
          <div className="absolute -right-8 -bottom-8 w-44 h-44 bg-[#FACC15]/5 rounded-full blur-3xl pointer-events-none" />
        </div>
      </section>

      {/* Search and Category Filter Navigation */}
      <section className="sticky top-[59px] z-30 bg-[#0B0B0D]/95 backdrop-blur-md pt-3 pb-2.5 border-b border-[#2A2A32]">
        <div className="max-w-6xl mx-auto px-4 space-y-2.5">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#71717A]" />
            <input
              type="text"
              placeholder="Buscar ceviche, michelada, nachos, fresas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-2xl bg-[#151519] border border-[#2A2A32] text-xs sm:text-sm text-white placeholder-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
          </div>

          {/* Category Tabs: Strictly 1. Bebidas preparadas, 2. Ceviches, 3. Snacks, 4. Fresas con crema, 5. Aguas y sodas */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <button
              onClick={() => setSelectedCategorySlug('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap transition-all border ${
                selectedCategorySlug === 'all'
                  ? 'bg-[#FACC15] text-[#0B0B0D] border-[#FDE047] shadow-md shadow-[#FACC15]/20'
                  : 'bg-[#151519] text-[#D4D4D8] hover:bg-[#1B1B20] border-[#2A2A32]'
              }`}
            >
              Todos los platillos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategorySlug(cat.slug)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                  selectedCategorySlug === cat.slug
                    ? 'bg-[#FACC15] text-[#0B0B0D] border-[#FDE047] shadow-md shadow-[#FACC15]/20'
                    : 'bg-[#151519] text-[#D4D4D8] hover:bg-[#1B1B20] border-[#2A2A32]'
                }`}
              >
                {getCategoryIcon(cat.slug)}
                <span>{cat.name}</span>
                <span className={`text-[10px] ml-0.5 px-1.5 py-0.2 rounded-full font-bold ${
                  selectedCategorySlug === cat.slug
                    ? 'bg-[#0B0B0D] text-[#FACC15]'
                    : 'bg-[#0E0E11] text-[#A1A1AA] border border-[#2A2A32]'
                }`}>
                  {cat.products.length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Catalog - Strictly Separated by Category */}
      <main className="max-w-6xl mx-auto px-4 py-6 flex-1 w-full space-y-10">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#A1A1AA]">
            <Loader2 className="w-8 h-8 animate-spin text-[#FACC15]" />
            <p className="text-sm font-bold">Cargando menú de Donde Mely...</p>
          </div>
        ) : totalFilteredProducts === 0 ? (
          <div className="py-20 text-center space-y-2 bg-[#151519] border border-[#2A2A32] rounded-3xl p-8">
            <p className="text-[#F4F4F5] font-black text-base">No se encontraron productos.</p>
            <p className="text-xs text-[#A1A1AA]">Intenta buscar con otro término o selecciona otra categoría.</p>
          </div>
        ) : (
          displayCategories.map((category) => (
            <section
              key={category.id}
              id={`cat-${category.slug}`}
              className="space-y-4"
            >
              {/* Category Header with Divider */}
              <div className="border-b border-[#2A2A32] pb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#151519] border border-[#2A2A32] flex items-center justify-center">
                    {getCategoryIcon(category.slug)}
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                      {category.name}
                    </h2>
                    <span className="text-[11px] text-[#A1A1AA] font-medium">
                      {category.products.length} {category.products.length === 1 ? 'opción disponible' : 'opciones disponibles'}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#151519] text-[#FACC15] border border-[#2A2A32]">
                  Donde Mely
                </span>
              </div>

              {/* 1:1 Square Product Cards Grid for this category */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {category.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={(p) => setActiveProduct(p)}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      {/* Floating Bottom Cart Bar (Appears when items in cart) */}
      {cartTotalItems > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4 max-w-lg mx-auto animate-slide-up">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-[#151519]/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between border border-[#FACC15]/30 active:scale-[0.99] transition-all hover:bg-[#1B1B20]"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#0B0B0D] flex items-center justify-center font-black text-sm shadow">
                {cartTotalItems}
              </div>
              <div className="text-left">
                <span className="text-[11px] text-[#FACC15] font-black uppercase tracking-wider block leading-tight">
                  Ver mi pedido
                </span>
                <span className="text-xs text-[#A1A1AA]">
                  {cartTotalItems} {cartTotalItems === 1 ? 'producto seleccionado' : 'productos seleccionados'}
                </span>
              </div>
            </div>

            <div className="text-right flex items-center gap-1.5">
              <span className="text-[#FACC15] font-black text-xs">Q</span>
              <span className="text-lg font-black text-white">
                {cartTotalPrice.toFixed(2)}
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Product Customization Modal */}
      <ProductModal
        product={activeProduct}
        isOpen={Boolean(activeProduct)}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        orderType={orderType}
        onOrderTypeChange={(t) => setOrderType(t)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onOrderSuccess={(order) => {
          setCartItems([]);
          setConfirmedOrder(order);
        }}
      />

      {/* Order Confirmation Modal */}
      <OrderSuccessModal
        order={confirmedOrder}
        isOpen={Boolean(confirmedOrder)}
        onClose={() => setConfirmedOrder(null)}
      />
    </div>
  );
}
