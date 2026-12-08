/**
 * ============================================================================
 * MODULO 11: CONTROL DE INVENTARIOS Y KARDEX (INVENTORY CONTROL)
 * ============================================================================
 * 
 * GUIA FACIL PARA ENTENDER ESTE MODULO:
 * Este modulo sirve para llevar el control de los productos que tienes en
 * el almacen o bodega. Te dice cuanto producto entra, cuanto sale, cuanto te
 * queda y cuanto dinero vale toda esa mercancia guardada.
 * 
 * GLOSARIO SENCILLO DE PALABRAS Y ABREVIATURAS:
 * 
 * 1. SKU (Stock Keeping Unit):
 *    Es el codigo unico de cada producto (como su cedula o codigo de barra).
 *    Ejemplo: 'PROD-001'.
 * 
 * 2. KARDEX:
 *    Es la tarjeta o registro donde anotas todo lo que entra y sale de la bodega.
 *    Formula basica del Kardex:
 *    Existencia Final = Existencia Inicial + Entradas - Salidas.
 * 
 * 3. STOCK MINIMO (SM):
 *    Es la cantidad minima de producto que debes tener siempre de reserva
 *    para no quedarte sin nada si se atrasa el proveedor o si vendes mucho.
 * 
 * 4. PUNTO DE REORDEN (ROP - Reorder Point):
 *    Es la alarma que te avisa cuando debes hacer un nuevo pedido al proveedor
 *    para que la mercancia llegue antes de que se te agote el stock minimo.
 *    Formula: Stock Minimo * 1.5
 * 
 * 5. VALOR DEL INVENTARIO:
 *    Es el dinero total que tienes invertido en ese producto.
 *    Formula: Existencia Final * Costo Unitario.
 * 
 * 6. SEMAFORO DE ALERTAS:
 *    - AGOTADO: Te quedaste en 0 unidades (no tienes nada para vender).
 *    - CRITICO: Tienes igual o menos del Stock Minimo (peligro de agotarse).
 *    - REORDEN: Estas cerca del limite, es momento de llamar al proveedor.
 *    - OPTIMO: Tienes suficiente producto para trabajar tranquilo.
 */

/**
 * Informacion de un producto individual en el almacen.
 */
export interface InventoryProduct {
    id: string;
    sku: string;
    nombre: string;
    stock?: number;
    existenciaInicial: number;
    entradas: number;
    salidas: number;
    existenciaFinal: number;
    costoUnitario: number;
    valorInventario: number;
    stockMinimo: number;
    puntoReorden: number;
    estado: 'AGOTADO' | 'CRITICO' | 'REORDEN' | 'OPTIMO' | 'SOBRESTOCK';
}

/**
 * Resumen general de todo el almacen.
 */
export interface InventoryControlResult {
    productos: InventoryProduct[];
    resumen: {
        totalItemsDistintos: number;
        totalUnidadesFisicas: number;
        valorTotalInventario: number;
        productosEnAlerta: number;
        productosAgotados: number;
    };
}

/**
 * Funcion principal que calcula el Kardex y las alertas del inventario.
 * 
 * @param customProducts Lista de productos que el usuario ingreso en la pantalla.
 * @returns Lista con los productos calculados y el total de dinero en bodega.
 */
export const calculateInventoryControl = (
    customProducts?: Partial<InventoryProduct>[]
): InventoryControlResult => {
    // Lista de productos de ejemplo si el usuario no ha ingresado ninguno
    const defaultProducts: Partial<InventoryProduct>[] = [
        { id: '1', sku: 'PROD-001', nombre: 'materia prima a (acero galvanizado)', existenciaInicial: 500, entradas: 300, salidas: 650, costoUnitario: 120, stockMinimo: 200, puntoReorden: 300 },
        { id: '2', sku: 'PROD-002', nombre: 'componente electronico microcontrolador', existenciaInicial: 1200, entradas: 800, salidas: 950, costoUnitario: 45, stockMinimo: 400, puntoReorden: 600 },
        { id: '3', sku: 'PROD-003', nombre: 'empaque y embalaje biodegradable', existenciaInicial: 3000, entradas: 1500, salidas: 4200, costoUnitario: 8.5, stockMinimo: 1000, puntoReorden: 1500 },
        { id: '4', sku: 'PROD-004', nombre: 'insumo quimico base polimero', existenciaInicial: 150, entradas: 0, salidas: 150, costoUnitario: 350, stockMinimo: 50, puntoReorden: 80 },
        { id: '5', sku: 'PROD-005', nombre: 'producto terminado modelo premium x', existenciaInicial: 400, entradas: 600, salidas: 250, costoUnitario: 850, stockMinimo: 150, puntoReorden: 250 },
    ];

    // Tomamos la lista del usuario o la lista por defecto
    const source = customProducts !== undefined ? customProducts : defaultProducts;

    // Procesamos cada producto uno por uno
    const productos: InventoryProduct[] = source.map((p, idx) => {
        const id = p.id || String(idx + 1);
        const sku = p.sku || `SKU-${100 + idx}`;
        // Convertimos el nombre a minusculas para mantener el orden
        const nombre = (p.nombre || `producto ${idx + 1}`).toLowerCase();

        // Formula: Existencia Final Calculada = Existencia Inicial + Entradas - Salidas
        const rawStock = (p as any).stock !== undefined
            ? Number((p as any).stock)
            : p.existenciaFinal !== undefined
                ? Number(p.existenciaFinal)
                : Math.max(Number(p.existenciaInicial || 0) + Number(p.entradas || 0) - Number(p.salidas || 0), 0);

        // El stock no puede ser negativo, si da menos de cero lo dejamos en 0
        const existenciaFinal = Math.max(0, rawStock);
        const existenciaInicial = (p as any).stock !== undefined ? existenciaFinal : Number(p.existenciaInicial || 0);
        const entradas = Number(p.entradas || 0);
        const salidas = Number(p.salidas || 0);
        const costoUnitario = Number(p.costoUnitario || 0);

        // Formula: Valor Inventario = Existencia Final * Costo Unitario
        const valorInventario = existenciaFinal * costoUnitario;

        // Stock Minimo de reserva
        const stockMinimo = Number(p.stockMinimo || 100);

        // Formula: Punto de Reorden = Stock Minimo * 1.5
        const puntoReorden = Number(p.puntoReorden || Math.round(stockMinimo * 1.5));

        // Determinamos el color o estado del semaforo segun la cantidad que queda
        let estado: InventoryProduct['estado'] = 'OPTIMO';
        if (existenciaFinal === 0) {
            estado = 'AGOTADO';
        } else if (existenciaFinal <= stockMinimo) {
            estado = 'CRITICO';
        } else if (existenciaFinal <= stockMinimo + 3) {
            estado = 'REORDEN';
        } else {
            estado = 'OPTIMO';
        }

        return {
            id,
            sku,
            nombre,
            stock: existenciaFinal,
            existenciaInicial,
            entradas,
            salidas,
            existenciaFinal,
            costoUnitario,
            valorInventario,
            stockMinimo,
            puntoReorden,
            estado,
        };
    });

    // Formula: Total Items Distintos = Cantidad de productos en la lista
    const totalItemsDistintos = productos.length;

    // Formula: Total Unidades Fisicas = Suma de todas las Existencias Finales
    const totalUnidadesFisicas = productos.reduce((a, b) => a + b.existenciaFinal, 0);

    // Formula: Valor Total Inventario = Suma de todos los Valores de Inventario en dinero
    const valorTotalInventario = productos.reduce((a, b) => a + b.valorInventario, 0);

    // Cantidad de productos en zona de peligro (agotados, criticos o en reorden)
    const productosEnAlerta = productos.filter(p => p.estado === 'CRITICO' || p.estado === 'REORDEN' || p.estado === 'AGOTADO').length;

    // Cantidad de productos con stock en 0
    const productosAgotados = productos.filter(p => p.estado === 'AGOTADO').length;

    return {
        productos,
        resumen: {
            totalItemsDistintos,
            totalUnidadesFisicas,
            valorTotalInventario,
            productosEnAlerta,
            productosAgotados,
        },
    };
};
