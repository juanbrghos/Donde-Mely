'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChefHat, Lock, User, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function KitchenLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionInProgress = useRef(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submissionInProgress.current) return;
    setError('');

    const cleanUsername = username.trim();
    const cleanPassword = password;

    if (!cleanUsername || !cleanPassword) {
      setError('Por favor ingresa tu usuario y contraseña.');
      return;
    }

    submissionInProgress.current = true;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/kitchen/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUsername, password: cleanPassword }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Usuario o contraseña incorrectos.');
      }

      router.refresh();
      window.location.assign('/cocina');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error de autenticación. Intenta nuevamente.');
      }
    } finally {
      submissionInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Back to Client Menu */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15] hover:text-[#FDE047] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al menú de clientes</span>
        </Link>

        {/* Card */}
        <div className="bg-[#151519] border border-[#2A2A32] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-3">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-[#2A2A32] bg-[#0E0E11] mx-auto shadow-md">
              <Image
                src="/menu/Logo.webp"
                alt="Logo Oficial Donde Mely"
                fill
                sizes="64px"
                className="object-contain p-1"
                priority
              />
            </div>
            <div>
              <h1 className="text-xl font-black text-white">Panel de Cocina & Caja</h1>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Acceso exclusivo para el personal autorizado
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Usuario de cocina
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3.5 text-[#71717A]" />
                <input
                  type="text"
                  required
                  autoComplete="off"
                  disabled={isSubmitting}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ingresa tu usuario"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[#71717A]" />
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0B0D] font-black text-sm shadow-lg shadow-[#FACC15]/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verificando credenciales...</span>
                </>
              ) : (
                <span>Ingresar al Sistema</span>
              )}
            </button>
          </form>

          <div className="pt-2 text-center">
            <span className="text-[11px] text-[#71717A]">
              Cevichería Donde Mely • Sistema de Pedidos 2026
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
