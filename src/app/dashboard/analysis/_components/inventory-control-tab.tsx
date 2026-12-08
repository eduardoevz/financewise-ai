'use client';

/**
 * ============================================================================
 * MODULO 11: CONTROL DE INVENTARIOS Y KARDEX (INTERFAZ VISUAL)
 * ============================================================================
 * 
 * GUIA FACIL PARA TU AMIGA:
 * 1. Formulario Superior: Sirve para registrar productos nuevos en bodega.
 *    - Stock Inicial: Debe ser mayor a 0 y solo numeros enteros.
 *    - Costo Unitario: Cuanto cuesta comprar cada unidad (solo numeros).
 *    - Nombre: Se convierte a minusculas automaticamente para evitar duplicados.
 * 2. Tabla Central (Kardex): Muestra las existencias reales, entradas, salidas y valor en $.
 * 3. Formulario Inferior (Vender): Permite registrar una venta y descuenta el stock al instante.
 * 4. Semaforo de Alertas: Te avisa en color rojo si un producto esta en stock critico o agotado.
 */

import { useState, useMemo, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Boxes,
  Plus,
  Trash2,
  Loader2,
  PackagePlus,
  ShoppingCart,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { calculateInventoryControl, InventoryProduct } from '@/lib/finance-calculations';
import { Button } from '@/components/ui/button';
import { saveInventory, getInventory } from '@/lib/firebase/firestore';

interface InventoryControlTabProps {
  formatNumber: (val?: number | null) => string;
  userId?: string;
}

interface ProductFormErrors {
  sku?: string;
  nombre?: string;
  stock?: string;
  costo?: string;
  stockMin?: string;
}

interface SaleFormErrors {
  productId?: string;
  quantity?: string;
}

export function InventoryControlTab({ formatNumber, userId }: InventoryControlTabProps) {
  const [products, setProducts] = useState<Partial<InventoryProduct>[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Formulario superior: Crear Producto (SKU, Descripción, Stock Inicial, Costo Unitario, Stock Mínimo)
  const [newSku, setNewSku] = useState('');
  const [newNombre, setNewNombre] = useState('');
  const [newStock, setNewStock] = useState<number | string>('');
  const [newCosto, setNewCosto] = useState<number | string>('');
  const [newStockMin, setNewStockMin] = useState<number | string>('');

  // Estados de errores de validación
  const [formErrors, setFormErrors] = useState<ProductFormErrors>({});
  const [saleErrors, setSaleErrors] = useState<SaleFormErrors>({});

  // Módulo inferior exclusivo: Vender Producto
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [saleQuantity, setSaleQuantity] = useState<number | string>('');
  const [operationFeedback, setOperationFeedback] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // Modal de confirmación para eliminar producto
  const [productToDelete, setProductToDelete] = useState<Partial<InventoryProduct> | null>(null);

  const saleSectionRef = useRef<HTMLDivElement | null>(null);
  const isLoadedRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Cargar datos del inventario (LocalStorage primero, luego Firestore)
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setIsLoading(true);
      const storageKey = userId ? `inventory_${userId}` : 'inventory_guest';

      let cachedProducts: Partial<InventoryProduct>[] = [];
      try {
        const local = localStorage.getItem(storageKey);
        if (local) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed)) {
            // Normalizar todos los nombres en minúsculas
            cachedProducts = parsed.map((p: any) => ({
              ...p,
              nombre: p.nombre ? String(p.nombre).toLowerCase() : ''
            }));
            if (isMounted) {
              setProducts(cachedProducts);
            }
          }
        }
      } catch (err) {
        console.warn('Error reading inventory from localStorage:', err);
      }

      if (userId) {
        try {
          const cloudData = await getInventory(userId);
          if (isMounted && cloudData) {
            const normalizedCloud = cloudData.map((p: any) => ({
              ...p,
              nombre: p.nombre ? String(p.nombre).toLowerCase() : ''
            }));
            setProducts(normalizedCloud);
            localStorage.setItem(storageKey, JSON.stringify(normalizedCloud));
          } else if (cachedProducts.length > 0) {
            await saveInventory(userId, cachedProducts);
          }
        } catch (err) {
          console.warn('Error reading inventory from Firestore:', err);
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

  // 2. Persistencia automática
  const triggerAutoSave = (updatedProducts: Partial<InventoryProduct>[]) => {
    if (!isLoadedRef.current) return;
    setSaveStatus('saving');

    const storageKey = userId ? `inventory_${userId}` : 'inventory_guest';
    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedProducts));
    } catch (err) {
      console.warn('Error saving inventory to localStorage:', err);
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(async () => {
      if (userId) {
        try {
          await saveInventory(userId, updatedProducts);
        } catch (err) {
          console.error('Error saving inventory to Firestore:', err);
        }
      }
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }, 700);
  };

  const inventory = useMemo(() => {
    return calculateInventoryControl(products);
  }, [products]);

  // ==========================================
  // VALIDACIONES DEL FORMULARIO DE PRODUCTO
  // ==========================================
  const validateProductForm = (): boolean => {
    const errors: ProductFormErrors = {};

    // 1. Validación de SKU
    const trimmedSku = newSku.trim().toUpperCase();
    if (trimmedSku) {
      if (trimmedSku.length < 2) {
        errors.sku = 'El código SKU debe tener al menos 2 caracteres.';
      } else if (trimmedSku.length > 30) {
        errors.sku = 'El código SKU no puede exceder 30 caracteres.';
      } else if (products.some((p) => p.sku?.trim().toUpperCase() === trimmedSku)) {
        errors.sku = `El código SKU "${trimmedSku}" ya está registrado en otro producto.`;
      }
    }

    // 2. Validación de Nombre / Descripción (en minúsculas)
    const trimmedNombre = newNombre.trim().toLowerCase();
    if (!trimmedNombre) {
      errors.nombre = 'La descripción del producto es obligatoria.';
    } else if (trimmedNombre.length < 2) {
      errors.nombre = 'El nombre debe tener al menos 2 caracteres.';
    } else if (trimmedNombre.length > 100) {
      errors.nombre = 'El nombre no puede exceder 100 caracteres.';
    } else if (products.some((p) => (p.nombre || '').trim().toLowerCase() === trimmedNombre)) {
      errors.nombre = `Ya existe un producto con el nombre "${trimmedNombre}".`;
    }

    // 3. Validación de Stock Inicial: no puede ser negativo ni 0, solo números
    if (newStock === '' || newStock === undefined) {
      errors.stock = 'El stock inicial es obligatorio.';
    } else {
      const stockNum = Number(newStock);
      if (isNaN(stockNum)) {
        errors.stock = 'Solo se permiten números (sin letras).';
      } else if (stockNum <= 0) {
        errors.stock = 'El stock inicial debe ser mayor a 0 (no puede ser 0 ni negativo).';
      } else if (!Number.isInteger(stockNum)) {
        errors.stock = 'El stock debe ser un número entero sin decimales.';
      } else if (stockNum > 10000000) {
        errors.stock = 'El stock no puede superar 10,000,000 unidades.';
      }
    }

    // 4. Validación de Costo Unitario: no puede ser negativo ni 0, solo números
    if (newCosto === '' || newCosto === undefined) {
      errors.costo = 'El costo unitario es obligatorio.';
    } else {
      const costoNum = Number(newCosto);
      if (isNaN(costoNum)) {
        errors.costo = 'Solo se permiten números (sin letras).';
      } else if (costoNum <= 0) {
        errors.costo = 'El costo unitario debe ser mayor a 0 (no puede ser 0 ni negativo).';
      } else if (costoNum > 100000000) {
        errors.costo = 'El costo no puede superar $100,000,000.';
      }
    }

    // 5. Validación de Stock Mínimo: no puede ser negativo ni 0, solo números
    if (newStockMin === '' || newStockMin === undefined) {
      errors.stockMin = 'El stock mínimo es obligatorio.';
    } else {
      const stockMinNum = Number(newStockMin);
      if (isNaN(stockMinNum)) {
        errors.stockMin = 'Solo se permiten números (sin letras).';
      } else if (stockMinNum <= 0) {
        errors.stockMin = 'El stock mínimo debe ser mayor a 0 (no puede ser 0 ni negativo).';
      } else if (!Number.isInteger(stockMinNum)) {
        errors.stockMin = 'El stock mínimo debe ser un número entero sin decimales.';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Registrar nuevo producto con validación
  const handleAddProduct = () => {
    if (!validateProductForm()) {
      setOperationFeedback({
        type: 'error',
        text: 'Por favor corrige los campos señalados en rojo antes de añadir el producto.'
      });
      return;
    }

    const stockVal = Number(newStock);
    const stockMinVal = Number(newStockMin);
    const costoVal = Number(newCosto);
    const skuVal = newSku.trim().toUpperCase() || `SKU-${100 + products.length + 1}`;
    const nombreVal = newNombre.trim().toLowerCase();

    const newP: Partial<InventoryProduct> = {
      id: String(Date.now()),
      sku: skuVal,
      nombre: nombreVal,
      stock: stockVal,
      existenciaInicial: stockVal,
      entradas: stockVal,
      salidas: 0,
      existenciaFinal: stockVal,
      costoUnitario: costoVal,
      valorInventario: stockVal * costoVal,
      stockMinimo: stockMinVal,
      puntoReorden: stockMinVal + 3,
    };

    const updated = [...products, newP];
    setProducts(updated);
    setNewSku('');
    setNewNombre('');
    setNewStock('');
    setNewCosto('');
    setNewStockMin('');
    setFormErrors({});

    setOperationFeedback({
      type: 'success',
      text: `Producto "${nombreVal}" registrado exitosamente con ${stockVal} unidades en inventario.`
    });
    setTimeout(() => setOperationFeedback(null), 5000);

    triggerAutoSave(updated);
  };

  // Confirmar y eliminar producto
  const confirmDeleteProduct = () => {
    if (!productToDelete?.id) return;
    const id = productToDelete.id;
    const deletedName = productToDelete.nombre ? productToDelete.nombre.toLowerCase() : 'producto';
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    if (selectedProductId === id) setSelectedProductId('');
    setProductToDelete(null);

    setOperationFeedback({
      type: 'success',
      text: `El producto "${deletedName}" fue eliminado correctamente del inventario.`
    });
    setTimeout(() => setOperationFeedback(null), 4000);

    triggerAutoSave(updated);
  };

  // ==========================================
  // VALIDACIONES DEL MÓDULO DE VENTA
  // ==========================================
  const validateSaleForm = (): boolean => {
    const errors: SaleFormErrors = {};

    if (!selectedProductId) {
      errors.productId = 'Por favor selecciona un producto para registrar la venta.';
    } else {
      const prod = products.find((p) => p.id === selectedProductId);
      if (!prod) {
        errors.productId = 'El producto seleccionado no existe en el catálogo.';
      } else {
        const currentStock = prod.stock ?? prod.existenciaFinal ?? 0;
        if (currentStock <= 0) {
          errors.productId = `El producto "${prod.nombre}" está agotado (Stock: 0 u). No se pueden realizar ventas.`;
        }
      }
    }

    if (saleQuantity === '' || saleQuantity === undefined) {
      errors.quantity = 'Ingresa la cantidad que deseas vender.';
    } else {
      const qty = Number(saleQuantity);
      if (isNaN(qty)) {
        errors.quantity = 'Solo se permiten números (sin letras).';
      } else if (qty <= 0) {
        errors.quantity = 'La cantidad a vender debe ser mayor a 0 (no puede ser 0 ni negativa).';
      } else if (!Number.isInteger(qty)) {
        errors.quantity = 'La cantidad debe ser un número entero sin decimales.';
      } else if (selectedProductId) {
        const prod = products.find((p) => p.id === selectedProductId);
        const currentStock = prod?.stock ?? prod?.existenciaFinal ?? 0;
        if (qty > currentStock) {
          errors.quantity = `Stock insuficiente: Solo dispones de ${currentStock} unidades en stock.`;
        }
      }
    }

    setSaleErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Ejecutar Venta con validación estricta
  const handleExecuteSale = () => {
    if (!validateSaleForm()) {
      return;
    }

    const qty = Number(saleQuantity);
    const prodIndex = products.findIndex((p) => p.id === selectedProductId);
    if (prodIndex === -1) return;

    const currentProd = products[prodIndex];
    const currentStock = currentProd.stock ?? currentProd.existenciaFinal ?? 0;

    const newStockVal = Math.max(0, currentStock - qty);
    const newSalidasVal = Number(currentProd.salidas || 0) + qty;
    const costo = Number(currentProd.costoUnitario || 0);
    const newValorTotal = newStockVal * costo;

    const updated = [...products];
    updated[prodIndex] = {
      ...currentProd,
      stock: newStockVal,
      existenciaFinal: newStockVal,
      salidas: newSalidasVal,
      valorInventario: newValorTotal,
    };

    setProducts(updated);
    setSaleQuantity('');
    setSaleErrors({});

    const isAgotado = newStockVal === 0;
    const isCritico = newStockVal > 0 && newStockVal <= Number(currentProd.stockMinimo || 0);

    setOperationFeedback({
      type: isAgotado || isCritico ? 'warning' : 'success',
      text: `Venta exitosa: Se vendieron ${qty} unidades de "${currentProd.nombre ? currentProd.nombre.toLowerCase() : ''}" ($ ${formatNumber(qty * costo)}). Stock restante: ${newStockVal} u.${
        isAgotado
          ? ' ¡Atención: el producto ha quedado AGOTADO!'
          : isCritico
          ? ' ¡Alerta: el stock ha caído a nivel CRÍTICO!'
          : ''
      }`
    });
    setTimeout(() => setOperationFeedback(null), 6000);

    triggerAutoSave(updated);
  };

  const { productos, resumen } = inventory;
  const currentSaleProduct = productos.find((p) => p.id === selectedProductId);

  // Semáforo con la lógica EXACTA:
  // 🔴 Semáforo Rojo (Agotado): Stock === 0 o Stock <= Stock Mínimo
  // 🟡 Semáforo Amarillo/Naranja (Alerta Reposición): Stock > Stock Mínimo && Stock <= Stock Mínimo + 3
  // 🟢 Semáforo Verde (Normal / Suficiente): Stock > Stock Mínimo + 3
  const renderSemaforo = (stock: number, stockMinimo: number) => {
    if (stock === 0) {
      return (
        <Badge variant="destructive" className="bg-red-600 font-black flex items-center gap-1.5 whitespace-nowrap text-xs shadow-xs px-2.5 py-1">
          <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
          🔴 Agotado (Stock 0)
        </Badge>
      );
    }
    if (stock <= stockMinimo) {
      return (
        <Badge variant="destructive" className="bg-red-600/95 font-bold flex items-center gap-1.5 whitespace-nowrap text-xs shadow-xs px-2.5 py-1">
          🔴 Stock Crítico (≤ Mínimo)
        </Badge>
      );
    }
    if (stock <= stockMinimo + 3) {
      const margen = stock - stockMinimo;
      return (
        <Badge variant="outline" className="text-amber-800 bg-amber-50 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 font-bold flex items-center gap-1.5 whitespace-nowrap text-xs shadow-xs px-2.5 py-1">
          🟡 Alerta Reposición (+{margen} u)
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-emerald-700 bg-emerald-50 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 font-bold flex items-center gap-1.5 whitespace-nowrap text-xs shadow-xs px-2.5 py-1">
        🟢 Normal / Suficiente
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <CardHeader className="p-6 md:p-8 border-b border-border/60 bg-muted/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-orange-500/10 text-orange-700 dark:text-orange-400 shrink-0">
                <Boxes className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <CardTitle className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                    Control Básico de Inventarios
                  </CardTitle>
                  <Badge variant="outline" className="text-xs font-bold text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40">
                    Stock & Valuación
                  </Badge>
                  {saveStatus === 'saving' && (
                    <Badge variant="secondary" className="text-[11px] font-medium flex items-center gap-1 text-muted-foreground animate-pulse">
                      <Loader2 className="h-3 w-3 animate-spin" /> Guardando...
                    </Badge>
                  )}
                  {saveStatus === 'saved' && (
                    <Badge variant="outline" className="text-[11px] font-medium flex items-center gap-1 text-emerald-700 dark:text-emerald-400 border-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Guardado en tu cuenta
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs md:text-sm text-muted-foreground mt-1">
                  Gestión integral de existencias con validaciones estrictas de datos, valorización exacta y alertas de reposición automáticas.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-6">
          {/* Alerta / Notificación de Operaciones */}
          {operationFeedback && (
            <div
              className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2.5 transition-all shadow-xs ${
                operationFeedback.type === 'error'
                  ? 'bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/30'
                  : operationFeedback.type === 'warning'
                  ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {operationFeedback.type === 'error' ? (
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-600" />
              ) : operationFeedback.type === 'warning' ? (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span className="flex-1">{operationFeedback.text}</span>
              <button
                type="button"
                onClick={() => setOperationFeedback(null)}
                className="text-muted-foreground hover:text-foreground text-xs font-bold px-2 py-0.5 rounded"
              >
                ✕
              </button>
            </div>
          )}

          {/* 4 Tarjetas KPI de Resumen */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Valor Total del Inventario
              </div>
              <div className="text-2xl sm:text-3xl font-black text-primary tabular-nums tracking-tight my-2">
                $ {formatNumber(resumen.valorTotalInventario)}
              </div>
              <div className="text-xs text-muted-foreground font-medium">
                {resumen.totalUnidadesFisicas.toLocaleString('es-ES')} unidades físicas en stock
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Total de Ítems / Productos
              </div>
              <div className="text-2xl sm:text-3xl font-black text-foreground tabular-nums tracking-tight my-2">
                {resumen.totalItemsDistintos}
              </div>
              <div className="text-xs text-muted-foreground font-medium">
                Catálogo registrado
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Alerta de Reposición (🟡)
              </div>
              <div className={`text-2xl sm:text-3xl font-black tabular-nums tracking-tight my-2 ${resumen.productosEnAlerta > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'}`}>
                {resumen.productosEnAlerta}
              </div>
              <div className="text-xs text-muted-foreground font-medium">
                A +2 o +3 unidades del stock mínimo
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Productos en Rojo (🔴)
              </div>
              <div className={`text-2xl sm:text-3xl font-black tabular-nums tracking-tight my-2 ${resumen.productosAgotados > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                {resumen.productosAgotados}
              </div>
              <div className="text-xs text-muted-foreground font-medium">
                Agotados (0) o por debajo del mínimo
              </div>
            </div>
          </div>

          {/* Formulario Superior: Registro de Nuevo Producto con Validaciones */}
          <div className="p-5 rounded-2xl border border-border bg-card/60 shadow-xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-sm font-bold text-foreground flex items-center gap-2">
                <PackagePlus className="h-4 w-4 text-primary" /> Registrar Nuevo Producto en Inventario:
              </span>
              <span className="text-xs text-muted-foreground">
                Completa los campos obligatorios. No se permiten nombres ni SKUs duplicados.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
              {/* Casilla 1: SKU */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-foreground flex items-center justify-between">
                  <span>1. SKU / Código</span>
                  <span className="text-[10px] text-muted-foreground font-normal">(Opcional)</span>
                </Label>
                <Input
                  placeholder="ej. PR-01"
                  value={newSku}
                  onChange={(e) => {
                    setNewSku(e.target.value);
                    if (formErrors.sku) setFormErrors((prev) => ({ ...prev, sku: undefined }));
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddProduct(); }}
                  className={`text-xs h-9 font-mono ${formErrors.sku ? 'border-red-500 focus-visible:ring-red-500 bg-red-50/10' : ''}`}
                />
                {formErrors.sku ? (
                  <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-0.5">
                    <AlertCircle className="h-3 w-3 inline shrink-0" /> {formErrors.sku}
                  </p>
                ) : (
                  <span className="text-[10px] text-muted-foreground block">Clave identificadora única</span>
                )}
              </div>

              {/* Casilla 2: Nombre del Producto */}
              <div className="space-y-1 sm:col-span-1 lg:col-span-2">
                <Label className="text-xs font-bold text-foreground block">
                  2. Descripción del Producto
                </Label>
                <Input
                  placeholder="ej. agua purificada 500ml"
                  value={newNombre}
                  onChange={(e) => {
                    // Siempre en minúsculas en tiempo real
                    setNewNombre(e.target.value.toLowerCase());
                    if (formErrors.nombre) setFormErrors((prev) => ({ ...prev, nombre: undefined }));
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddProduct(); }}
                  className={`text-xs h-9 font-medium lowercase ${formErrors.nombre ? 'border-red-500 focus-visible:ring-red-500 bg-red-50/10' : ''}`}
                />
                {formErrors.nombre ? (
                  <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-0.5">
                    <AlertCircle className="h-3 w-3 inline shrink-0" /> {formErrors.nombre}
                  </p>
                ) : (
                  <span className="text-[10px] text-muted-foreground block">Nombre del artículo (se guarda en minúsculas)</span>
                )}
              </div>

              {/* Casilla 3: Stock */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-foreground block">
                  3. Stock Inicial
                </Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="ej. 100"
                  value={newStock}
                  onChange={(e) => {
                    // Solo números (sin letras ni símbolos)
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setNewStock(val === '' ? '' : Number(val));
                    if (formErrors.stock) setFormErrors((prev) => ({ ...prev, stock: undefined }));
                  }}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-', '.', ','].includes(e.key)) e.preventDefault();
                    if (e.key === 'Enter') handleAddProduct();
                  }}
                  className={`text-xs h-9 font-medium tabular-nums ${formErrors.stock ? 'border-red-500 focus-visible:ring-red-500 bg-red-50/10' : ''}`}
                />
                {formErrors.stock ? (
                  <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-0.5">
                    <AlertCircle className="h-3 w-3 inline shrink-0" /> {formErrors.stock}
                  </p>
                ) : (
                  <span className="text-[10px] text-muted-foreground block">Solo números enteros mayores a 0</span>
                )}
              </div>

              {/* Casilla 4: Costo Unitario */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-foreground block">
                  4. Costo Unit. ($)
                </Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="ej. 150.00"
                  value={newCosto}
                  onChange={(e) => {
                    // Solo números y un punto decimal (sin letras)
                    let val = e.target.value.replace(/[^0-9.]/g, '');
                    const parts = val.split('.');
                    if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
                    setNewCosto(val);
                    if (formErrors.costo) setFormErrors((prev) => ({ ...prev, costo: undefined }));
                  }}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
                    if (e.key === 'Enter') handleAddProduct();
                  }}
                  className={`text-xs h-9 font-medium tabular-nums ${formErrors.costo ? 'border-red-500 focus-visible:ring-red-500 bg-red-50/10' : ''}`}
                />
                {formErrors.costo ? (
                  <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-0.5">
                    <AlertCircle className="h-3 w-3 inline shrink-0" /> {formErrors.costo}
                  </p>
                ) : (
                  <span className="text-[10px] text-muted-foreground block">Solo números mayores a 0</span>
                )}
              </div>

              {/* Casilla 5: Stock Mínimo */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-foreground block">
                  5. Stock Mínimo
                </Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="ej. 30"
                  value={newStockMin}
                  onChange={(e) => {
                    // Solo números (sin letras ni símbolos)
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setNewStockMin(val === '' ? '' : Number(val));
                    if (formErrors.stockMin) setFormErrors((prev) => ({ ...prev, stockMin: undefined }));
                  }}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-', '.', ','].includes(e.key)) e.preventDefault();
                    if (e.key === 'Enter') handleAddProduct();
                  }}
                  className={`text-xs h-9 font-medium tabular-nums ${formErrors.stockMin ? 'border-red-500 focus-visible:ring-red-500 bg-red-50/10' : ''}`}
                />
                {formErrors.stockMin ? (
                  <p className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-0.5">
                    <AlertCircle className="h-3 w-3 inline shrink-0" /> {formErrors.stockMin}
                  </p>
                ) : (
                  <span className="text-[10px] text-muted-foreground block">Solo números enteros mayores a 0</span>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-border/60">
              <Button onClick={handleAddProduct} size="sm" className="font-bold text-xs px-6 h-9 shadow-sm">
                <Plus className="h-4 w-4 mr-1.5" /> Añadir Producto
              </Button>
            </div>
          </div>

          {/* Tabla de Control de Inventario con Entradas, Salidas y Valor Total */}
          <div className="rounded-2xl border border-border/80 overflow-x-auto shadow-xs">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/70 border-b border-border">
                  <TableHead className="font-bold text-foreground text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    SKU / Código
                  </TableHead>
                  <TableHead className="font-bold text-foreground text-xs uppercase tracking-wider py-3.5 min-w-[180px]">
                    Descripción del Producto
                  </TableHead>
                  <TableHead className="text-right font-bold text-foreground text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    Stock Actual
                  </TableHead>
                  <TableHead className="text-right font-bold text-emerald-700 dark:text-emerald-400 text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    (+) Entradas
                  </TableHead>
                  <TableHead className="text-right font-bold text-red-700 dark:text-red-400 text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    (-) Salidas
                  </TableHead>
                  <TableHead className="text-right font-bold text-foreground text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    Costo Unit. ($)
                  </TableHead>
                  <TableHead className="text-right font-bold text-primary text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    Valor Total ($)
                  </TableHead>
                  <TableHead className="text-center font-bold text-foreground text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    Stock Mínimo
                  </TableHead>
                  <TableHead className="text-center font-bold text-foreground text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    Estado y Alerta
                  </TableHead>
                  <TableHead className="text-center font-bold text-foreground text-xs uppercase tracking-wider whitespace-nowrap py-3.5">
                    Acción
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-14 text-muted-foreground">
                      <div className="flex flex-col items-center justify-center space-y-2.5">
                        <div className="p-3 rounded-full bg-muted/60 text-muted-foreground">
                          <Boxes className="h-8 w-8 stroke-1" />
                        </div>
                        <p className="font-bold text-foreground text-base">No hay productos en inventario todavía</p>
                        <p className="text-xs text-muted-foreground max-w-md">
                          Ingresa tus productos en el formulario de arriba con su stock y costo. Podrás vender productos abajo y monitorear el semáforo de reposición en tiempo real.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  productos.map((item) => {
                    const currentStock = item.stock ?? item.existenciaFinal ?? 0;
                    const costoUnit = item.costoUnitario || 0;
                    const salidasCant = item.salidas || 0;
                    const entradasCant = (item.entradas !== undefined && item.entradas > 0) ? item.entradas : currentStock;
                    const valorEntradas = currentStock * costoUnit;
                    const valorSalidas = salidasCant * costoUnit;
                    const valorTotal = currentStock * costoUnit;

                    return (
                      <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                        {/* SKU */}
                        <TableCell className="py-3">
                          <span className="font-mono text-xs font-semibold whitespace-nowrap tracking-tight px-2 py-1 rounded bg-muted/50 border border-border/40 text-foreground inline-block">
                            {item.sku}
                          </span>
                        </TableCell>

                        {/* Descripción */}
                        <TableCell className="font-semibold text-foreground text-sm py-3 lowercase" title={item.nombre ? item.nombre.toLowerCase() : ''}>
                          {item.nombre ? item.nombre.toLowerCase() : ''}
                        </TableCell>

                        {/* Stock Actual */}
                        <TableCell className="text-right tabular-nums font-black text-foreground text-sm py-3">
                          {currentStock.toLocaleString('es-ES')} u
                        </TableCell>

                        {/* Entradas (+) con Valor Económico exacto: Stock * Costo Unitario */}
                        <TableCell className="text-right py-3 tabular-nums">
                          <div className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                            +{entradasCant.toLocaleString('es-ES')} u
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            $ {formatNumber(valorEntradas)}
                          </div>
                        </TableCell>

                        {/* Salidas (-) con Valor Económico */}
                        <TableCell className="text-right py-3 tabular-nums">
                          <div className="font-bold text-red-700 dark:text-red-400 text-xs">
                            -{salidasCant.toLocaleString('es-ES')} u
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            $ {formatNumber(valorSalidas)}
                          </div>
                        </TableCell>

                        {/* Costo Unitario */}
                        <TableCell className="text-right tabular-nums font-medium text-foreground py-3">
                          $ {formatNumber(costoUnit)}
                        </TableCell>

                        {/* Valor Total = Stock * Costo Unitario */}
                        <TableCell className="text-right tabular-nums font-black text-primary text-sm py-3">
                          $ {formatNumber(valorTotal)}
                        </TableCell>

                        {/* Stock Mínimo */}
                        <TableCell className="text-center tabular-nums text-muted-foreground text-xs py-3">
                          <span className="px-2 py-0.5 rounded bg-muted/40 font-semibold">
                            {item.stockMinimo.toLocaleString('es-ES')} u
                          </span>
                        </TableCell>

                        {/* Semáforo de Estado y Alerta */}
                        <TableCell className="text-center py-3">
                          {renderSemaforo(currentStock, item.stockMinimo)}
                        </TableCell>

                        {/* Acciones (con confirmación de seguridad para eliminar) */}
                        <TableCell className="text-center py-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setProductToDelete(item)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                            title="Eliminar producto"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              {productos.length > 0 && (
                <TableFooter>
                  <TableRow className="bg-muted font-bold text-sm border-t-2 border-border">
                    <TableCell colSpan={2} className="font-black text-foreground uppercase tracking-wide py-3.5">
                      TOTAL GENERAL DE INVENTARIO:
                    </TableCell>
                    <TableCell className="text-right font-black text-foreground text-base py-3.5 tabular-nums">
                      {resumen.totalUnidadesFisicas.toLocaleString('es-ES')} u
                    </TableCell>
                    <TableCell className="text-right text-emerald-700 font-bold py-3.5 tabular-nums">
                      $ {formatNumber(productos.reduce((acc, p) => acc + ((p.stock ?? p.existenciaFinal ?? 0) * (p.costoUnitario || 0)), 0))}
                    </TableCell>
                    <TableCell className="text-right text-red-700 font-bold py-3.5 tabular-nums">
                      $ {formatNumber(productos.reduce((acc, p) => acc + (p.salidas || 0) * (p.costoUnitario || 0), 0))}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground py-3.5">—</TableCell>
                    <TableCell className="text-right font-black text-primary text-base py-3.5 tabular-nums">
                      $ {formatNumber(resumen.valorTotalInventario)}
                    </TableCell>
                    <TableCell colSpan={3} className="py-3.5"></TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>

          {/* MÓDULO EXCLUSIVO DE VENTA ABAJO CON VALIDACIONES */}
          <div ref={saleSectionRef} className="pt-2">
            <div className="p-6 rounded-3xl border-2 border-emerald-500/40 bg-emerald-500/5 shadow-xs space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-border/60">
                <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <ShoppingCart className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-foreground">
                    Vender Producto (Salida de Inventario)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Elige el producto y la cantidad vendida. El sistema validará que haya suficiente stock, descontará las unidades y recalculará el Valor Total.
                  </p>
                </div>
              </div>

              {/* Formulario de Venta con Validación */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {/* Selector de Producto */}
                <div className="md:col-span-6 space-y-1.5">
                  <Label className="text-xs font-bold text-foreground flex items-center justify-between">
                    <span>1. Elegir Producto a Vender:</span>
                    {currentSaleProduct && (
                      <span className="text-[10px] text-muted-foreground">
                        Disponible: <strong>{currentSaleProduct.stock} u</strong>
                      </span>
                    )}
                  </Label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      if (saleErrors.productId) setSaleErrors((prev) => ({ ...prev, productId: undefined }));
                    }}
                    className={`w-full rounded-xl border bg-background px-3 py-2.5 text-xs font-semibold shadow-xs transition-colors ${
                      saleErrors.productId ? 'border-red-500 focus:ring-red-500 bg-red-50/10' : 'border-border'
                    }`}
                  >
                    <option value="">-- Elige un producto del inventario --</option>
                    {productos.map((p) => {
                      const pStock = p.stock ?? p.existenciaFinal ?? 0;
                      return (
                        <option key={p.id} value={p.id} disabled={pStock === 0}>
                          [{p.sku}] {p.nombre ? p.nombre.toLowerCase() : ''} — Stock: {pStock} u — Costo: ${formatNumber(p.costoUnitario)} {pStock === 0 ? '(AGOTADO)' : ''}
                        </option>
                      );
                    })}
                  </select>
                  {saleErrors.productId && (
                    <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3.5 w-3.5 inline shrink-0" /> {saleErrors.productId}
                    </p>
                  )}
                </div>

                {/* Cantidad a Vender */}
                <div className="md:col-span-3 space-y-1.5">
                  <Label className="text-xs font-bold text-foreground block">
                    2. Cantidad a Vender (u):
                  </Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="ej. 5"
                    value={saleQuantity}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, '');
                      setSaleQuantity(val === '' ? '' : Number(val));
                      if (saleErrors.quantity) setSaleErrors((prev) => ({ ...prev, quantity: undefined }));
                    }}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-', '.', ','].includes(e.key)) e.preventDefault();
                      if (e.key === 'Enter') handleExecuteSale();
                    }}
                    className={`text-xs h-10 font-bold tabular-nums ${
                      saleErrors.quantity ? 'border-red-500 focus-visible:ring-red-500 bg-red-50/10' : ''
                    }`}
                  />
                  {saleErrors.quantity && (
                    <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3.5 w-3.5 inline shrink-0" /> {saleErrors.quantity}
                    </p>
                  )}
                </div>

                {/* Botón de Vender Producto */}
                <div className="md:col-span-3 flex items-end">
                  <Button
                    onClick={handleExecuteSale}
                    disabled={!selectedProductId || (currentSaleProduct ? (currentSaleProduct.stock ?? 0) === 0 : false)}
                    className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm flex items-center justify-center gap-2"
                  >
                    <ShoppingCart className="h-4 w-4" /> Vender Producto
                  </Button>
                </div>
              </div>

              {/* Vista previa en tiempo real de la venta */}
              {currentSaleProduct && Number(saleQuantity) > 0 && !saleErrors.quantity && (
                <div className="p-4 rounded-2xl bg-background/80 border border-emerald-500/20 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Stock Actual:</span>
                    <span className="font-bold text-foreground text-sm">
                      {(currentSaleProduct.stock ?? currentSaleProduct.existenciaFinal ?? 0)} u
                    </span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                      Nuevo Stock Restante:
                    </span>
                    <span className={`font-black text-sm ${(currentSaleProduct.stock ?? 0) - Number(saleQuantity) <= (currentSaleProduct.stockMinimo ?? 0) ? 'text-red-600' : 'text-emerald-600'}`}>
                      {Math.max(0, (currentSaleProduct.stock ?? 0) - Number(saleQuantity))} u
                    </span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                      Valor Salida (Venta):
                    </span>
                    <span className="font-extrabold text-sm tabular-nums text-red-600 dark:text-red-400">
                      $ {formatNumber(Number(saleQuantity) * (currentSaleProduct.costoUnitario || 0))}
                    </span>
                    <span className="text-[10px] text-muted-foreground block">
                      ({saleQuantity} u × ${formatNumber(currentSaleProduct.costoUnitario)})
                    </span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                      Nuevo Valor Total:
                    </span>
                    <span className="font-black text-primary text-sm tabular-nums">
                      $ {formatNumber(
                        Math.max(0, (currentSaleProduct.stock ?? 0) - Number(saleQuantity)) * (currentSaleProduct.costoUnitario || 0)
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal de Confirmación de Eliminación */}
      <AlertDialog open={!!productToDelete} onOpenChange={(open) => { if (!open) setProductToDelete(null); }}>
        <AlertDialogContent className="rounded-3xl border border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-black flex items-center gap-2 text-foreground">
              <ShieldAlert className="h-5 w-5 text-red-600" /> Confirmar Eliminación de Producto
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground space-y-2 pt-2">
              <p>
                ¿Estás seguro de que deseas eliminar del inventario el producto{' '}
                <strong className="text-foreground lowercase">&quot;{productToDelete?.nombre ? productToDelete.nombre.toLowerCase() : ''}&quot;</strong> (SKU: {productToDelete?.sku})?
              </p>
              <div className="p-3 rounded-xl bg-muted/50 border border-border/60 text-xs">
                <div className="flex justify-between py-0.5">
                  <span>Stock a dar de baja:</span>
                  <strong className="text-foreground">{productToDelete?.stock} unidades</strong>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>Valorización a descontar:</span>
                  <strong className="text-red-600">$ {formatNumber(productToDelete?.valorInventario)}</strong>
                </div>
              </div>
              <p className="text-[11px] text-red-600 font-semibold">
                Esta acción no se puede deshacer. Se actualizarán los totales del inventario de forma inmediata.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="font-bold text-xs rounded-xl">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteProduct}
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              Sí, Eliminar Producto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
