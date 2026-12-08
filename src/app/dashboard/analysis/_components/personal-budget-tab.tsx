'use client';

// ============================================================================
// MODULO 10: PRESUPUESTO PERSONAL Y METODO 50 / 30 / 20
// ============================================================================
// Este modulo ayuda a gestionar las finanzas personales o de socios fundadores
// distribuyendo los ingresos netos en 3 categorias clasicas recomendadas:
//
// 1. Necesidades (50%): Gastos vitales ineludibles (alquiler, alimentos, servicios basicos, salud).
// 2. Deseos (30%): Calidad de vida y entretenimiento (salidas, compras personales, suscripciones).
// 3. Ahorro e Inversion (20%): Fondo de emergencia, amortizacion de deudas o inversiones futuras.
//
// Permite agregar conceptos en vivo, ver el porcentaje real consumido y guardar en Firestore/LocalStorage.
// ============================================================================

import { useState, useMemo, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserCheck, Wallet, PieChart, TrendingUp, AlertCircle, CheckCircle2, Plus, Trash2, Loader2 } from 'lucide-react';
import { calculatePersonalBudget, PersonalBudgetItem } from '@/lib/finance-calculations';
import { Button } from '@/components/ui/button';
import { savePersonalBudget, getPersonalBudget } from '@/lib/firebase/firestore';

interface PersonalBudgetTabProps {
  formatNumber: (val?: number | null) => string;
  userId?: string;
}

export function PersonalBudgetTab({ formatNumber, userId }: PersonalBudgetTabProps) {
  const [ingresoNeto, setIngresoNeto] = useState<number>(0);
  const [items, setItems] = useState<PersonalBudgetItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const [newItemConcepto, setNewItemConcepto] = useState('');
  const [newItemMonto, setNewItemMonto] = useState<number>(1000);
  const [newItemTipo, setNewItemTipo] = useState<'necesidad' | 'deseo' | 'ahorro'>('necesidad');
  const [newItemCategoria, setNewItemCategoria] = useState('');

  const isLoadedRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Cargar datos del presupuesto (LocalStorage primero como fallback instantáneo, luego Firestore)
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setIsLoading(true);
      const storageKey = userId ? `personal_budget_${userId}` : 'personal_budget_guest';

      // Cargar caché local inmediato
      let cachedIngreso = 0;
      let cachedItems: PersonalBudgetItem[] = [];
      try {
        const local = localStorage.getItem(storageKey);
        if (local) {
          const parsed = JSON.parse(local);
          if (parsed && typeof parsed === 'object') {
            cachedIngreso = Number(parsed.ingresoNeto) || 0;
            cachedItems = Array.isArray(parsed.items) ? parsed.items : [];
            if (isMounted) {
              setIngresoNeto(cachedIngreso);
              setItems(cachedItems);
            }
          }
        }
      } catch (err) {
        console.warn('Error reading personal budget from localStorage:', err);
      }

      // Si hay usuario autenticado, cargar desde Firestore para sincronización en la nube
      if (userId) {
        try {
          const cloudData = await getPersonalBudget(userId);
          if (isMounted && cloudData) {
            setIngresoNeto(cloudData.ingresoNeto || 0);
            setItems(cloudData.items || []);
            // Actualizar caché local
            localStorage.setItem(storageKey, JSON.stringify(cloudData));
          } else if (cachedItems.length > 0) {
            // Si la nube estaba vacía pero tenemos datos locales, sincronizar a la nube
            await savePersonalBudget(userId, { ingresoNeto: cachedIngreso, items: cachedItems });
          }
        } catch (err) {
          console.warn('Error reading personal budget from Firestore:', err);
        }
      }

      if (isMounted) {
        setIsLoading(false);
        isLoadedRef.current = true;
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [userId]);

  // 2. Persistir automáticamente cuando el usuario cambia ingresos o cuentas
  const triggerAutoSave = (newIngreso: number, newItems: PersonalBudgetItem[]) => {
    if (!isLoadedRef.current) return;
    setSaveStatus('saving');

    const storageKey = userId ? `personal_budget_${userId}` : 'personal_budget_guest';
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ingresoNeto: newIngreso, items: newItems }));
    } catch (err) {
      console.warn('Error saving to localStorage:', err);
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(async () => {
      if (userId) {
        try {
          await savePersonalBudget(userId, { ingresoNeto: newIngreso, items: newItems });
        } catch (err) {
          console.error('Error saving personal budget to Firestore:', err);
        }
      }
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }, 700);
  };

  const handleIngresoChange = (val: number) => {
    setIngresoNeto(val);
    triggerAutoSave(val, items);
  };

  const budget = useMemo(() => {
    return calculatePersonalBudget(Number(ingresoNeto) || 0, items);
  }, [ingresoNeto, items]);

  const handleAddItem = () => {
    if (!newItemConcepto.trim()) return;
    const newItem: PersonalBudgetItem = {
      id: String(Date.now()),
      categoria: newItemCategoria.trim() || (newItemTipo === 'necesidad' ? 'Necesidades' : newItemTipo === 'deseo' ? 'Estilo de vida' : 'Ahorro'),
      tipo: newItemTipo,
      concepto: newItemConcepto.trim(),
      montoMensual: Math.max(0, Number(newItemMonto) || 0),
    };
    const updated = [...items, newItem];
    setItems(updated);
    setNewItemConcepto('');
    setNewItemCategoria('');
    setNewItemMonto(1000);
    triggerAutoSave(ingresoNeto, updated);
  };

  const handleRemoveItem = (id: string) => {
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    triggerAutoSave(ingresoNeto, updated);
  };

  const { totalNecesidades, totalDeseos, totalAhorro, totalGastos, saldoDisponible, distribucionPct, diagnosticoRegla503020 } = budget;

  return (
    <div className="space-y-6">
      <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <CardHeader className="p-6 md:p-8 border-b border-border/60 bg-muted/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                <UserCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <CardTitle className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                    Presupuesto Personal
                  </CardTitle>
                  <Badge variant="outline" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40">
                    Regla 50 / 30 / 20
                  </Badge>
                  {saveStatus === 'saving' && (
                    <Badge variant="secondary" className="text-[11px] font-medium flex items-center gap-1 text-muted-foreground animate-pulse">
                      <Loader2 className="h-3 w-3 animate-spin" /> Guardando...
                    </Badge>
                  )}
                  {saveStatus === 'saved' && (
                    <Badge variant="outline" className="text-[11px] font-medium flex items-center gap-1 text-emerald-700 dark:text-emerald-400 border-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Guardado
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs md:text-sm text-muted-foreground mt-1">
                  Control de finanzas personales. Ingresa tus cuentas y montos; todo se guarda automáticamente en tu cuenta de usuario.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-6">
          {/* Ingreso Neto y 4 Tarjetas de Diagnóstico */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Ingreso Neto Mensual */}
            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between">
              <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Ingreso Neto Mensual ($)
              </Label>
              <div className="my-2">
                <Input
                  type="number"
                  placeholder="0.00"
                  value={ingresoNeto === 0 ? '' : ingresoNeto}
                  onChange={(e) => handleIngresoChange(Number(e.target.value))}
                  className="text-xl sm:text-2xl font-black h-12 text-primary"
                />
              </div>
              <div className="text-[11px] text-muted-foreground font-medium">
                Base total para el cálculo 50/30/20
              </div>
            </div>

            {/* Necesidades (50%) */}
            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <span>Necesidades (Meta ≤ 50%)</span>
                <Badge variant={distribucionPct.necesidades <= 50 ? 'default' : 'destructive'} className="text-[10px]">
                  {distribucionPct.necesidades.toFixed(1)}%
                </Badge>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-foreground tabular-nums tracking-tight my-2">
                $ {formatNumber(totalNecesidades)}
              </div>
              {/* Barra de Progreso */}
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full ${distribucionPct.necesidades <= 50 ? 'bg-blue-600' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(distribucionPct.necesidades, 100)}%` }}
                />
              </div>
            </div>

            {/* Deseos (30%) */}
            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <span>Deseos (Meta ≤ 30%)</span>
                <Badge variant={distribucionPct.deseos <= 30 ? 'default' : 'destructive'} className="text-[10px]">
                  {distribucionPct.deseos.toFixed(1)}%
                </Badge>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-foreground tabular-nums tracking-tight my-2">
                $ {formatNumber(totalDeseos)}
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full ${distribucionPct.deseos <= 30 ? 'bg-amber-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(distribucionPct.deseos, 100)}%` }}
                />
              </div>
            </div>

            {/* Ahorro e Inversión (20%) */}
            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <span>Ahorro (Meta ≥ 20%)</span>
                <Badge variant={distribucionPct.ahorro >= 20 ? 'default' : 'secondary'} className="text-[10px]">
                  {distribucionPct.ahorro.toFixed(1)}%
                </Badge>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight my-2">
                $ {formatNumber(totalAhorro)}
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full ${distribucionPct.ahorro >= 20 ? 'bg-emerald-600' : 'bg-amber-500'}`}
                  style={{ width: `${Math.min(distribucionPct.ahorro, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Banner de Diagnóstico y Salud Financiera */}
          <div className="p-4 rounded-2xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-foreground">Salud Financiera Personal:</span>
                <Badge
                  variant={items.length === 0 ? 'secondary' : (diagnosticoRegla503020.estadoSaludFinanciera === 'Excelente' ? 'default' : 'secondary')}
                  className="font-bold text-xs"
                >
                  {items.length === 0 ? 'Sin registros' : diagnosticoRegla503020.estadoSaludFinanciera}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  (Saldo Libre Remanente: <strong>$ {formatNumber(saldoDisponible)}</strong>)
                </span>
              </div>
              <ul className="text-xs text-muted-foreground space-y-0.5">
                {items.length === 0 ? (
                  <li>• Agrega tus cuentas y gastos habituales abajo para generar tu diagnóstico personalizado.</li>
                ) : (
                  diagnosticoRegla503020.recomendaciones.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))
                )}
              </ul>
            </div>
          </div>

          {/* Formulario para Añadir Nuevo Concepto */}
          <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-3">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-primary" /> Agregar Cuenta o Concepto al Presupuesto:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              <Input
                placeholder="Concepto (ej. Alquiler, Comida)"
                value={newItemConcepto}
                onChange={(e) => setNewItemConcepto(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddItem(); }}
                className="text-xs"
              />
              <Input
                placeholder="Categoría (ej. Vivienda, Ocio)"
                value={newItemCategoria}
                onChange={(e) => setNewItemCategoria(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddItem(); }}
                className="text-xs"
              />
              <select
                value={newItemTipo}
                onChange={(e) => setNewItemTipo(e.target.value as any)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold"
              >
                <option value="necesidad">Necesidad (50%)</option>
                <option value="deseo">Deseo / Estilo (30%)</option>
                <option value="ahorro">Ahorro / Inversión (20%)</option>
              </select>
              <Input
                type="number"
                placeholder="Monto ($)"
                value={newItemMonto}
                onChange={(e) => setNewItemMonto(Number(e.target.value))}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddItem(); }}
                className="text-xs font-bold"
              />
              <Button onClick={handleAddItem} size="sm" className="font-bold text-xs">
                Añadir Cuenta
              </Button>
            </div>
          </div>

          {/* Tabla de Partidas Presupuestarias */}
          <div className="rounded-2xl border border-border/80 overflow-x-auto shadow-xs">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 border-b">
                  <TableHead className="font-bold text-foreground">Concepto</TableHead>
                  <TableHead className="font-bold text-foreground">Categoría</TableHead>
                  <TableHead className="font-bold text-foreground">Clasificación 50/30/20</TableHead>
                  <TableHead className="text-right font-bold text-foreground">Monto Mensual ($)</TableHead>
                  <TableHead className="text-right font-bold text-foreground">% del Ingreso</TableHead>
                  <TableHead className="text-center font-bold text-foreground">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Wallet className="h-8 w-8 text-muted-foreground/40 stroke-1" />
                        <p className="font-bold text-foreground text-sm">No has ingresado cuentas todavía</p>
                        <p className="text-xs text-muted-foreground max-w-md">
                          Ingresa tus conceptos y montos en el formulario superior para comenzar tu presupuesto personal. Los datos quedan guardados permanentemente en tu cuenta.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/30">
                      <TableCell className="font-bold text-foreground">{item.concepto}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{item.categoria}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            item.tipo === 'necesidad'
                              ? 'text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/40'
                              : item.tipo === 'deseo'
                              ? 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40'
                              : 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40'
                          }
                        >
                          {item.tipo === 'necesidad' ? 'Necesidad (50%)' : item.tipo === 'deseo' ? 'Deseo (30%)' : 'Ahorro (20%)'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">$ {formatNumber(item.montoMensual)}</TableCell>
                      <TableCell className="text-right text-muted-foreground text-xs">
                        {ingresoNeto > 0 ? ((item.montoMensual / ingresoNeto) * 100).toFixed(1) : 0}%
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveItem(item.id)}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-red-600"
                          title="Eliminar cuenta"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              {items.length > 0 && (
                <TableFooter>
                  <TableRow className="bg-muted font-bold text-base">
                    <TableCell colSpan={3} className="font-bold">TOTAL GASTOS Y AHORRO</TableCell>
                    <TableCell className="text-right font-black text-primary text-base">$ {formatNumber(totalGastos)}</TableCell>
                    <TableCell className="text-right font-bold text-foreground">
                      {ingresoNeto > 0 ? ((totalGastos / ingresoNeto) * 100).toFixed(1) : 0}%
                    </TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
