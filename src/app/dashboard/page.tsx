'use client';

/**
 * ============================================================================
 * PANEL PRINCIPAL (DASHBOARD)
 * ============================================================================
 * 
 * GUIA SENCILLA:
 * Esta es la pantalla principal que ve el usuario despues de iniciar sesion.
 * Permite elegir como cargar los estados financieros (Excel, Manual o Foto),
 * ver el estado de la cuenta y acceder a los reportes anteriores.
 */

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/loading-spinner';
import type { UserRole } from '@/types';
import {
  FileText,
  FileSpreadsheet,
  Camera,
  Menu,
  BrainCircuit,
  ArrowRight,
  TrendingUp,
  BarChart3,
  ShieldCheck,
  Building2,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

// Roles que tienen permiso de acceder al area contable y gerencial
const privilegedRoles: UserRole[] = ['contabilidad', 'gerencia'];

// Opciones de carga de estados financieros
const METODOS_CARGA = [
  {
    titulo: 'Carga Manual',
    descripcion: 'Ingresa o edita cada cuenta del balance y estado de resultados en formularios interactivos.',
    icono: FileText,
    url: '/dashboard/upload/manual',
    colorFondo: 'from-blue-500/15 to-blue-300/20',
    colorTexto: 'text-blue-600 dark:text-blue-400',
    colorBorde: 'border-blue-300/30',
    accionTexto: 'Comenzar Formulario',
    destacado: false,
  },
  {
    titulo: 'Subir Archivo Excel',
    descripcion: 'Importa tus archivos .xlsx o .csv con deteccion y normalizacion automatica de cuentas.',
    icono: FileSpreadsheet,
    url: '/dashboard/upload/excel',
    colorFondo: 'from-blue-600 to-blue-500',
    colorTexto: 'text-white',
    colorBorde: 'border-blue-500/40',
    accionTexto: 'Importar Archivo',
    destacado: true,
  },
  {
    titulo: 'Escanear Foto / Imagen',
    descripcion: 'Digitaliza documentos fisicos o capturas de pantalla mediante reconocimiento inteligente.',
    icono: Camera,
    url: '/dashboard/upload/photo',
    colorFondo: 'from-blue-500/15 to-blue-300/20',
    colorTexto: 'text-blue-600 dark:text-blue-400',
    colorBorde: 'border-blue-300/30',
    accionTexto: 'Escanear Documento',
    destacado: false,
  },
];

export default function DashboardPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Proteccion de ruta: Redirige al login si no ha iniciado sesion
  useEffect(() => {
    if (isClient && !loading) {
      if (!user) {
        router.replace('/login');
      } else if (user.profile && !privilegedRoles.includes(user.profile.areaDeTrabajo)) {
        router.replace('/welcome');
      }
    }
  }, [user, loading, router, isClient]);

  // Pantalla de carga mientras se verifica el usuario
  if (!isClient || loading || !user || !user.profile) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <LoadingSpinner className="h-12 w-12 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Barra de navegacion superior */}
      <header className="sticky top-0 z-50 glass-header px-4 md:px-8 py-3.5 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-400 flex items-center justify-center shadow-md shadow-blue-500/25">
              <BrainCircuit className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                FinanceWise AI
              </h1>
              <p className="text-[11px] text-muted-foreground hidden sm:block">Plataforma de Inteligencia Financiera</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <p className="text-sm font-semibold text-foreground">{user.profile.nombre}</p>
              <div className="flex items-center justify-end gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-medium text-muted-foreground capitalize">
                  {user.profile.areaDeTrabajo}
                </span>
              </div>
            </div>

            {/* Menu desplegable de usuario */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-xl border-border/80 hover:bg-muted/80">
                  <Menu className="h-5 w-5 text-foreground" />
                  <span className="sr-only">Abrir menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl border-border">
                <DropdownMenuLabel className="font-bold">Mi Cuenta</DropdownMenuLabel>
                <div className="px-2 py-1 text-xs text-muted-foreground sm:hidden">
                  <p className="font-semibold text-foreground">{user.profile.nombre}</p>
                  <p className="capitalize">{user.profile.areaDeTrabajo}</p>
                </div>
                <DropdownMenuSeparator />
                <Link href="/dashboard/reports" passHref>
                  <DropdownMenuItem className="cursor-pointer">
                    <BarChart3 className="mr-2 h-4 w-4 text-primary" /> Reportes Guardados
                  </DropdownMenuItem>
                </Link>
                <Link href="/dashboard/about" passHref>
                  <DropdownMenuItem className="cursor-pointer">
                    <Building2 className="mr-2 h-4 w-4 text-primary" /> Acerca de la Empresa
                  </DropdownMenuItem>
                </Link>
                <Link href="/dashboard/legal" passHref>
                  <DropdownMenuItem className="cursor-pointer">
                    <ShieldCheck className="mr-2 h-4 w-4 text-primary" /> Procesos Legales
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive font-medium cursor-pointer">
                  Cerrar Sesion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Banner de Bienvenida */}
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-card via-blue-50/20 to-blue-100/10 dark:from-card dark:via-blue-950/20 dark:to-card p-6 md:p-10 shadow-sm">
            <div className="relative z-10 max-w-4xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
                Analisis Financiero Integral
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
                Toma decisiones estrategicas con diagnostico financiero completo
              </h2>
            </div>
            <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 pointer-events-none flex items-center justify-center">
              <TrendingUp className="w-72 h-72 text-primary" />
            </div>
          </div>

          {/* Seccion de Metodos de Carga */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xl font-bold text-foreground">Carga y Diagnostico de Estados Financieros</h3>
                <p className="text-sm text-muted-foreground">Selecciona el metodo que prefieras para ingresar tus balances y resultados.</p>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary font-medium">
                <Zap className="mr-1 h-3 w-3" /> Procesamiento Instantaneo
              </Badge>
            </div>

            {/* Tarjetas de opciones */}
            <div className="grid md:grid-cols-3 gap-6 pt-2">
              {METODOS_CARGA.map((metodo) => {
                const IconComponent = metodo.icono;
                return (
                  <Link key={metodo.titulo} href={metodo.url} className="group block focus:outline-none">
                    <div className={`h-full rounded-2xl border p-6 backdrop-blur-sm transition-all duration-300 flex flex-col justify-between ${
                      metodo.destacado
                        ? 'border-primary/40 bg-gradient-to-b from-card to-blue-50/30 dark:to-blue-950/20 shadow-md hover:shadow-xl hover:border-primary hover:-translate-y-1 relative'
                        : 'border-border/80 bg-card hover:border-primary/40 hover:shadow-lg hover:-translate-y-1'
                    }`}>
                      {metodo.destacado && (
                        <div className="absolute top-3 right-3">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary text-white shadow-xs">
                            Recomendado
                          </span>
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className={`h-14 w-14 rounded-2xl bg-gradient-to-tr ${metodo.colorFondo} ${metodo.colorTexto} border ${metodo.colorBorde} flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}>
                          <IconComponent className="h-7 w-7" />
                        </div>
                        <div className="space-y-1.5">
                          <h4 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                            {metodo.titulo}
                          </h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {metodo.descripcion}
                          </p>
                        </div>
                      </div>

                      <div className="pt-6 mt-4 border-t border-border/60 flex items-center justify-between text-sm font-semibold text-primary">
                        <span>{metodo.accionTexto}</span>
                        <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
