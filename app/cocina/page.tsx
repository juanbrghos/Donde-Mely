'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Order, OrderStatus, OrderType, Category } from '@/lib/types';
import { requiresBeerSelection } from '@/lib/types';
import { ManualOrderModal } from '@/components/ManualOrderModal';
import { isSafeGoogleMapsUrl } from '@/lib/validations';
import {
  ChefHat,
  LogOut,
  PlusCircle,
  RefreshCw,
  Clock,
  MapPin,
  UtensilsCrossed,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  Calendar,
  Filter,
  Check,
  ShoppingBag,
  Truck,
  Trash2
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface DailyStats {
  date: string;
  totalRevenue: number;
  totalOrders: number;
  notPickedUpCount: number;
  breakdown: {
    pickup: { count: number; revenue: number };
    delivery: { count: number; revenue: number };
    dineIn: { count: number; revenue: number };
  };
}

export default function KitchenDashboard() {
  const router = useRouter();

  // Data states
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<DailyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filters
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  
  // Date filter: defaults to current local date in YYYY-MM-DD format
  const getTodayString = () => {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  // Fetch orders and stats
  const fetchDashboardData = useCallback(async () => {
    try {
      const orderParams = new URLSearchParams();
      if (typeFilter !== 'ALL') orderParams.set('type', typeFilter);
      if (statusFilter !== 'ALL') orderParams.set('status', statusFilter);
      if (selectedDate) orderParams.set('date', selectedDate);

      const [resOrders, resStats, resCats] = await Promise.all([
        fetch(`/api/kitchen/orders?${orderParams.toString()}`),
        fetch(`/api/kitchen/stats?date=${selectedDate}`),
        fetch('/api/products'),
      ]);

      if (resOrders.status === 401 || resStats.status === 401) {
        router.push('/cocina/login');
        return;
      }

      const dataOrders = await resOrders.json();
      const dataStats = await resStats.json();
      const dataCats = await resCats.json();

      if (dataOrders.success) setOrders(dataOrders.orders);
      if (dataStats.success) setStats(dataStats.stats);
      if (dataCats.success) setCategories(dataCats.categories);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, selectedDate, router]);

  useEffect(() => {
    fetchDashboardData();
    // Auto-refresh interval (every 10 seconds)
    const interval = setInterval(fetchDashboardData, 10000);
    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  // Handle status update
  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/kitchen/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        fetchDashboardData();
      }
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (order: Order) => {
    if (!window.confirm(`¿Eliminar permanentemente la Orden #${order.orderNumber} de ${order.customerName}?`)) {
      return;
    }

    setDeletingId(order.id);
    try {
      const response = await fetch(`/api/kitchen/orders/${order.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'No se pudo eliminar el pedido.');
      }
      await fetchDashboardData();
    } catch (error) {
      console.error('Error deleting order:', error);
      window.alert(error instanceof Error ? error.message : 'No se pudo eliminar el pedido.');
    } finally {
      setDeletingId(null);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await fetch('/api/kitchen/logout', { method: 'POST' });
      router.push('/cocina/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Helper labels & styles
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('es-GT', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="px-2.5 py-1 rounded-full bg-[#EAB308]/15 text-[#FDE047] border border-[#FACC15]/30 text-xs font-black">
            Pendiente
          </span>
        );
      case 'PREPARING':
        return (
          <span className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 text-xs font-black animate-pulse">
            En preparación
          </span>
        );
      case 'READY':
        return (
          <span className="px-2.5 py-1 rounded-full bg-[#FACC15]/20 text-[#FACC15] border border-[#FACC15]/40 text-xs font-black">
            Listo para entrega
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-black">
            Entregado
          </span>
        );
      case 'NOT_PICKED_UP':
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-black">
            No recogido / Disp. demanda
          </span>
        );
    }
  };

  const getModalityBadge = (type: OrderType, table?: string | null) => {
    switch (type) {
      case 'PICKUP':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0E0E11] text-[#FACC15] border border-[#FACC15]/30 text-xs font-bold">
            <ShoppingBag className="w-3.5 h-3.5" /> Pasar a recoger
          </span>
        );
      case 'DELIVERY':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0E0E11] text-[#FDE047] border border-[#2A2A32] text-xs font-bold">
            <Truck className="w-3.5 h-3.5" /> A Domicilio
          </span>
        );
      case 'DINE_IN':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0E0E11] text-white border border-[#2A2A32] text-xs font-bold">
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#FACC15]" /> {table ? `Mesa: ${table}` : 'Mesa'}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#0E0E11]/95 backdrop-blur-md border-b border-[#2A2A32]">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-[#2A2A32] bg-[#0B0B0D] flex-shrink-0 shadow-md">
              <Image
                src="/menu/Logo.jpeg"
                alt="Logo Oficial Donde Mely"
                fill
                sizes="44px"
                className="object-contain p-0.5"
                priority
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-white leading-none">
                  Donde Mely • Cocina & Caja
                </h1>
                <span className="text-[10px] bg-[#FACC15]/10 text-[#FACC15] border border-[#FACC15]/30 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                  En Vivo
                </span>
              </div>
              <span className="text-xs text-[#A1A1AA]">
                Panel Operativo de Despacho e Ingresos
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setIsManualModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0B0D] font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-lg shadow-[#FACC15]/15 transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4 stroke-[2.5]" />
              <span>Tomar orden manual</span>
            </button>

            <Link
              href="/"
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#151519] hover:bg-[#1B1B20] text-[#D4D4D8] border border-[#2A2A32] text-xs font-bold transition-colors hidden md:inline-flex items-center gap-1"
            >
              Ver Menú Digital
            </Link>

            <button
              onClick={handleLogout}
              title="Cerrar sesión"
              className="p-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 transition-colors flex items-center gap-1 text-xs font-bold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-5 flex-1 w-full space-y-6">
        {/* SECTION: Ingresos del Día & Métricas */}
        <section className="bg-[#151519] border border-[#2A2A32] rounded-3xl p-4 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2A2A32] pb-4">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#FACC15] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" /> Resumen de Ingresos
              </span>
              <h2 className="text-xl font-black text-white mt-0.5">
                Ingresos del Día
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Se excluyen automáticamente del ingreso los pedidos marcados como &quot;No recogido / Disp. demanda&quot;
              </p>
            </div>

            {/* Date Selector */}
            <div className="flex items-center gap-2 self-start sm:self-auto bg-[#0E0E11] border border-[#2A2A32] rounded-2xl px-3 py-1.5">
              <Calendar className="w-4 h-4 text-[#FACC15]" />
              <span className="text-xs text-[#A1A1AA] font-bold">Fecha:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-white text-xs font-black focus:outline-none cursor-pointer"
              />
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Card 1: Total Revenue in Gold */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-200 flex flex-col justify-between shadow-lg">
              <span className="text-xs font-black text-[#FACC15] uppercase tracking-wider">
                Total Ingresos Netos
              </span>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-white flex items-baseline gap-1">
                  <span className="text-[#FACC15] text-lg font-bold">Q</span>
                  <span>{stats ? stats.totalRevenue.toFixed(2) : '0.00'}</span>
                </div>
              </div>
              <span className="text-[11px] text-[#A1A1AA]">
                {stats?.totalOrders || 0} pedidos registrados hoy
              </span>
            </div>

            {/* Card 2: Pickup Breakdown */}
            <div className="p-4 rounded-2xl bg-[#0E0E11] border border-[#2A2A32] flex flex-col justify-between">
              <span className="text-xs font-bold text-[#D4D4D8] uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-[#FACC15]" /> Para Recoger
              </span>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-black text-white">
                  Q{stats ? stats.breakdown.pickup.revenue.toFixed(2) : '0.00'}
                </div>
              </div>
              <span className="text-[11px] text-[#A1A1AA]">
                {stats?.breakdown.pickup.count || 0} órdenes
              </span>
            </div>

            {/* Card 3: Delivery Breakdown */}
            <div className="p-4 rounded-2xl bg-[#0E0E11] border border-[#2A2A32] flex flex-col justify-between">
              <span className="text-xs font-bold text-[#D4D4D8] uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#FDE047]" /> A Domicilio
              </span>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-black text-white">
                  Q{stats ? stats.breakdown.delivery.revenue.toFixed(2) : '0.00'}
                </div>
              </div>
              <span className="text-[11px] text-[#A1A1AA]">
                {stats?.breakdown.delivery.count || 0} órdenes
              </span>
            </div>

            {/* Card 4: Dine In Breakdown */}
            <div className="p-4 rounded-2xl bg-[#0E0E11] border border-[#2A2A32] flex flex-col justify-between">
              <span className="text-xs font-bold text-[#D4D4D8] uppercase tracking-wider flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5 text-white" /> Mesa Restaurante
              </span>
              <div className="my-2">
                <div className="text-xl sm:text-2xl font-black text-white">
                  Q{stats ? stats.breakdown.dineIn.revenue.toFixed(2) : '0.00'}
                </div>
              </div>
              <span className="text-[11px] text-[#A1A1AA]">
                {stats?.breakdown.dineIn.count || 0} órdenes
                {stats && stats.notPickedUpCount > 0 && (
                  <span className="text-rose-400 font-bold ml-1">
                    ({stats.notPickedUpCount} no recogidos)
                  </span>
                )}
              </span>
            </div>
          </div>
        </section>

        {/* SECTION: Queue Filters & Orders */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#151519] border border-[#2A2A32] p-4 rounded-2xl">
            {/* Filter by Order Type */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-xs font-bold text-[#A1A1AA] mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-[#FACC15]" /> Modalidad:
              </span>
              {[
                { id: 'ALL', label: 'Todos' },
                { id: 'PICKUP', label: 'Para pasar a traer (recoger)' },
                { id: 'DELIVERY', label: 'Entrega a domicilio' },
                { id: 'DINE_IN', label: 'Mesa de restaurante' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${
                    typeFilter === tab.id
                      ? 'bg-[#FACC15] text-[#0B0B0D] border-[#FDE047] font-black'
                      : 'bg-[#0E0E11] text-[#D4D4D8] hover:bg-[#1B1B20] border-[#2A2A32]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Filter by Order Status */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-xs font-bold text-[#A1A1AA] mr-1">Estado:</span>
              {[
                { id: 'ALL', label: 'Todos' },
                { id: 'PENDING', label: 'Pendiente' },
                { id: 'PREPARING', label: 'En preparación' },
                { id: 'READY', label: 'Listo' },
                { id: 'DELIVERED', label: 'Entregado' },
                { id: 'NOT_PICKED_UP', label: 'No recogido / Disp.' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#0B0B0D] border-white font-black'
                      : 'bg-[#0E0E11] text-[#A1A1AA] hover:bg-[#1B1B20] border-[#2A2A32]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                onClick={fetchDashboardData}
                title="Actualizar lista ahora"
                className="p-1.5 rounded-xl bg-[#0E0E11] hover:bg-[#1B1B20] border border-[#2A2A32] text-[#D4D4D8] transition-colors ml-1"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Orders List (Strictly Chronological) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#A1A1AA] font-bold px-1">
              <span>
                Cola de pedidos en orden cronológico ({orders.length} pedidos)
              </span>
              <span className="text-[11px] text-[#FACC15]">
                Orden estricto por hora de solicitud
              </span>
            </div>

            {loading ? (
              <div className="py-20 text-center text-[#A1A1AA]">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#FACC15]" />
                <span>Cargando cola de cocina...</span>
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-[#151519] border border-[#2A2A32] rounded-3xl p-12 text-center space-y-2">
                <ChefHat className="w-12 h-12 text-[#71717A] mx-auto" />
                <h3 className="text-base font-bold text-[#F4F4F5]">
                  No hay pedidos con estos filtros
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Los nuevos pedidos aparecerán aquí automáticamente en tiempo real.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {orders.map((order) => {
                  return (
                    <div
                      key={order.id}
                      className={`rounded-3xl border p-4 sm:p-5 flex flex-col justify-between transition-all shadow-xl ${
                        order.status === 'NOT_PICKED_UP'
                          ? 'bg-[#151519]/60 border-rose-900/40 opacity-70'
                          : order.status === 'READY'
                          ? 'bg-[#151519] border-[#FACC15]/40 shadow-[#FACC15]/5'
                          : order.status === 'PREPARING'
                          ? 'bg-[#151519] border-sky-500/40 shadow-sky-500/5'
                          : 'bg-[#151519] border-[#2A2A32]'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Order Header */}
                        <div className="flex items-start justify-between gap-2 border-b border-[#2A2A32] pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-base font-black text-white">
                                Orden #{order.orderNumber}
                              </span>
                              {order.isManual && (
                                <span className="text-[9px] bg-[#0E0E11] text-[#FACC15] border border-[#FACC15]/30 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">
                                  Manual
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-bold text-[#D4D4D8] mt-0.5">
                              {order.customerName}
                            </h4>
                          </div>

                          <div className="text-right flex flex-col items-end gap-1">
                            {getStatusBadge(order.status)}
                            <span className="text-[11px] text-[#A1A1AA] font-medium">
                              {formatTime(order.createdAt)}
                            </span>
                          </div>
                        </div>

                        {/* Modality & Specific Details */}
                        <div className="p-3 bg-[#0E0E11] rounded-2xl border border-[#2A2A32] space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            {getModalityBadge(order.orderType, order.tableNumber)}
                            <div className="text-right font-black text-white text-sm">
                              <span className="text-[#FACC15] text-xs">Q</span>
                              {order.total.toFixed(2)}
                            </div>
                          </div>

                          {/* Pickup Info + 40 min window */}
                          {order.orderType === 'PICKUP' && order.pickupTime && (
                            <div className="border-t border-[#2A2A32] pt-2 space-y-1 text-[11px]">
                              <div className="flex items-center justify-between text-[#FACC15] font-semibold">
                                <span>Hora programada para recoger:</span>
                                <span className="font-bold">{formatTime(order.pickupTime)}</span>
                              </div>
                              {order.pickupMarginEnd && (
                                <div className="flex items-center justify-between text-[#FDE047] font-medium">
                                  <span>Ventana límite (40 min):</span>
                                  <span>Hasta {formatTime(order.pickupMarginEnd)}</span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Delivery Address & Maps Link */}
                          {order.orderType === 'DELIVERY' && (
                            <div className="border-t border-[#2A2A32] pt-2 space-y-1.5 text-[11px]">
                              <div className="text-[#D4D4D8]">
                                <span className="text-[#A1A1AA] font-bold block">Dirección:</span>
                                <p className="font-medium text-white mt-0.5">
                                  {order.deliveryAddress}
                                </p>
                              </div>
                              {order.googleMapsUrl && isSafeGoogleMapsUrl(order.googleMapsUrl) && (
                                <a
                                  href={order.googleMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FACC15] hover:text-[#FDE047] underline"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Abrir ubicación en Google Maps</span>
                                </a>
                              )}
                            </div>
                          )}

                          {/* Dine In Table */}
                          {order.orderType === 'DINE_IN' && order.tableNumber && (
                            <div className="border-t border-[#2A2A32] pt-1 text-[#D4D4D8] text-[11px]">
                              Mesa asignada: <strong className="text-[#FACC15]">{order.tableNumber}</strong>
                            </div>
                          )}

                          {order.notes && (
                            <div className="border-t border-[#2A2A32] pt-1 text-[#A1A1AA] italic text-[11px]">
                              Nota: &quot;{order.notes}&quot;
                            </div>
                          )}
                        </div>

                        {/* Order Items List */}
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-[#A1A1AA] block">
                            Detalle de platillos:
                          </span>
                          {order.items.map((item) => {
                            let toppingsList: string[] = [];
                            if (item.selectedToppings) {
                              try {
                                toppingsList = JSON.parse(item.selectedToppings);
                              } catch {
                                toppingsList = [item.selectedToppings];
                              }
                            }

                            return (
                              <div
                                key={item.id}
                                className="p-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-xs flex items-start justify-between gap-2"
                              >
                                <div>
                                  <div className="font-bold text-white flex items-center gap-1.5">
                                    <span className="w-5 h-5 rounded-md bg-[#FACC15] text-[#0B0B0D] text-[11px] flex items-center justify-center font-black">
                                      {item.quantity}
                                    </span>
                                    <span>{item.productName}</span>
                                  </div>

                                  {item.selectedOption && (
                                    <span className="inline-block text-[10px] font-bold text-[#FACC15] bg-[#151519] border border-[#FACC15]/20 px-1.5 py-0.5 rounded mt-1">
                                      {requiresBeerSelection(item.productName)
                                        ? `Tipo de cerveza: ${item.selectedOption}`
                                        : item.selectedOption}
                                    </span>
                                  )}

                                  {toppingsList.length > 0 && (
                                    <div className="text-[10px] text-[#A1A1AA] mt-0.5">
                                      Toppings: {toppingsList.join(', ')}
                                    </div>
                                  )}

                                  {item.selectedSyrup && (
                                    <div className="text-[10px] text-[#A1A1AA] mt-0.5">
                                      Jarabe: {item.selectedSyrup}
                                    </div>
                                  )}
                                </div>

                                <span className="font-bold text-[#D4D4D8] text-xs whitespace-nowrap">
                                  Q{item.subtotal.toFixed(2)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Action Status Buttons */}
                      <div className="mt-4 pt-3 border-t border-[#2A2A32] space-y-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#A1A1AA] block">
                          Actualizar estado:
                        </span>

                        <div className="grid grid-cols-2 gap-1.5">
                          {order.status === 'PENDING' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'PREPARING')}
                              disabled={updatingId === order.id}
                              className="w-full py-2 px-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors col-span-2"
                            >
                              <span>Iniciar Preparación</span>
                            </button>
                          )}

                          {order.status === 'PREPARING' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'READY')}
                              disabled={updatingId === order.id}
                              className="w-full py-2 px-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0B0D] font-black text-xs flex items-center justify-center gap-1 transition-colors col-span-2 shadow"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Marcar como Listo</span>
                            </button>
                          )}

                          {order.status === 'READY' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'DELIVERED')}
                              disabled={updatingId === order.id}
                              className="w-full py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1 transition-colors col-span-2 shadow"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Marcar como Entregado</span>
                            </button>
                          )}

                          {/* Quick transitions if needed */}
                          {order.status !== 'DELIVERED' && order.status !== 'NOT_PICKED_UP' && (
                            <>
                              <button
                                onClick={() => handleUpdateStatus(order.id, 'DELIVERED')}
                                disabled={updatingId === order.id}
                                className="py-1.5 px-2 rounded-xl bg-[#0E0E11] hover:bg-emerald-950 hover:text-emerald-300 text-[#D4D4D8] border border-[#2A2A32] font-bold text-[11px] transition-colors"
                              >
                                ✓ Entregado
                              </button>

                              <button
                                onClick={() => {
                                  if (
                                    confirm(
                                      `¿Confirmas marcar la Orden #${order.orderNumber} como 'No recogido / Disponible según demanda'? Se excluirá automáticamente del cálculo de ingresos del día.`
                                    )
                                  ) {
                                    handleUpdateStatus(order.id, 'NOT_PICKED_UP');
                                  }
                                }}
                                disabled={updatingId === order.id}
                                className="py-1.5 px-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 font-bold text-[11px] transition-colors"
                              >
                                ✕ No recogido (Demanda)
                              </button>
                            </>
                          )}

                          {/* Reactivate option if previously marked delivered or not picked up */}
                          {(order.status === 'DELIVERED' || order.status === 'NOT_PICKED_UP') && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'READY')}
                              disabled={updatingId === order.id}
                              className="py-1.5 px-2 rounded-xl bg-[#0E0E11] hover:bg-[#1B1B20] text-[#A1A1AA] border border-[#2A2A32] font-bold text-[11px] col-span-2 transition-colors"
                            >
                              Reabrir orden a &quot;Listo&quot;
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order)}
                          disabled={deletingId === order.id || updatingId === order.id}
                          className="w-full py-2 px-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-50 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {deletingId === order.id ? 'Eliminando pedido...' : 'Eliminar pedido'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Manual Order Modal */}
      <ManualOrderModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        categories={categories}
        onOrderCreated={() => fetchDashboardData()}
      />
    </div>
  );
}
