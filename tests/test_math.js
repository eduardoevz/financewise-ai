const balanceGeneralData = [
  // Activos corrientes
  { name: 'Caja', actual: 1661119.6, anterior: 1563100, type: 'activo' },
  { name: 'Bancos', actual: 54367865.72, anterior: 70003520.72, type: 'activo' },
  { name: 'Equivalentes de efectivo', actual: 9674.56, anterior: 0, type: 'activo' },
  { name: 'Inventario', actual: 210603805.16, anterior: 216962086.32, type: 'activo' },
  { name: 'Clientes', actual: 1166072.6, anterior: 3333748.32, type: 'activo' },
  { name: 'IVA por cobrar', actual: 23343247.2, anterior: 25612262.76, type: 'activo' },
  { name: 'Otras cuentas por cobrar', actual: 20616969.52, anterior: 15798268.36, type: 'activo' },
  { name: 'Impuestos por recuperar', actual: 7078016.68, anterior: 3985807, type: 'activo' },
  { name: 'Otros activos no financieros', actual: 2807745.08, anterior: 2599851.8, type: 'activo' },

  // Propiedad, planta y equipo
  { name: 'Terrenos', actual: 65532752.88, anterior: 67345362.84, type: 'activo' },
  { name: 'Edificios', actual: 187241977.16, anterior: 174351784.32, type: 'activo' },
  { name: 'Equipo de oficina y otros equipos', actual: 97498573.2, anterior: 90409919.6, type: 'activo' },
  { name: 'Vehículos (equipo de transporte)', actual: 2228018.24, anterior: 2202375.56, type: 'activo' },
  { name: 'Construcciones en proceso', actual: 29856152.76, anterior: 19891979.24, type: 'activo' },

  // Otros activos no corrientes
  { name: 'Propiedades de inversión', actual: 8102592.96, anterior: 8529394.72, type: 'activo' },
  { name: 'Activos por derechos de uso', actual: 124548205.88, anterior: 125357821.12, type: 'activo' },
  { name: 'Crédito mercantil', actual: 74286832.2, anterior: 83685931.84, type: 'activo' },
  { name: 'Activos intangibles distintos al crédito mercantil', actual: 9300405.8, anterior: 9204595.12, type: 'activo' },
  { name: 'Activos por impuestos diferidos', actual: 45450747.72, anterior: 42490671.44, type: 'activo' },
  { name: 'Impuestos por recuperar a largo plazo', actual: 1149720.32, anterior: 1292621.96, type: 'activo' },
  { name: 'Otros activos financieros no corrientes', actual: 3885100.24, anterior: 3409304.36, type: 'activo' },

  // Pasivo corriente
  { name: 'Proveedores', actual: 242851720.44, anterior: 239063616.68, type: 'pasivo' },
  { name: 'Cuentas por pagar a partes relacionadas', actual: 2923439.96, anterior: 3581241.44, type: 'pasivo' },
  { name: 'Pasivos acumulados e ingresos diferidos', actual: 41645374.4, anterior: 36319388, type: 'pasivo' },
  { name: 'IVA por pagar', actual: 3088397.48, anterior: 4627322.84, type: 'pasivo' },
  { name: 'Retenciones por pagar', actual: 754017.88, anterior: 874575.52, type: 'pasivo' },
  { name: 'Otras cuentas por pagar', actual: 25262071.52, anterior: 29508954.44, type: 'pasivo' },
  { name: 'Impuesto sobre la renta por pagar', actual: 3538876.04, anterior: 8207372.6, type: 'pasivo' },
  { name: 'Pasivos por arrendamientos a corto plazo', actual: 10166406.32, anterior: 9280827.36, type: 'pasivo' },
  { name: 'Otras provisiones a corto plazo', actual: 2414451.48, anterior: 3292439.36, type: 'pasivo' },

  // Pasivo no corriente
  { name: 'Proveedores y otras cuentas por pagar a largo plazo', actual: 4419474.64, anterior: 5102468, type: 'pasivo' },
  { name: 'Impuestos por pagar a largo plazo', actual: 11901635.48, anterior: 14203341.88, type: 'pasivo' },
  { name: 'Pasivos por arrendamientos a largo plazo', actual: 148295961.8, anterior: 146989784.48, type: 'pasivo' },
  { name: 'Provisiones por beneficios a los empleados', actual: 7102234.44, anterior: 5875823.24, type: 'pasivo' },
  { name: 'Pasivo por impuestos diferidos', actual: 4634614.04, anterior: 4667332.32, type: 'pasivo' },

  // Patrimonio
  { name: 'Capital social', actual: 88254617.36, anterior: 89041153.6, type: 'capital' },
  { name: 'Prima en emisión de acciones', actual: -8167833.52, anterior: -10313180.92, type: 'capital' },
  { name: 'Utilidades acumuladas (incluye la utilidad del ejercicio)', actual: 352833386.64, anterior: 328198007.48, type: 'capital' },
  { name: 'Otros resultados integrales acumulados', actual: 28816749.08, anterior: 49509939.08, type: 'capital' },
];

let totalActivoActual = 0;
let totalActivoAnterior = 0;
let totalPasivoActual = 0;
let totalPasivoAnterior = 0;
let totalCapitalActual = 0;
let totalCapitalAnterior = 0;

let totalOrigen = 0;
let totalAplicacion = 0;

for (const item of balanceGeneralData) {
  const diff = item.actual - item.anterior;
  if (item.type === 'activo') {
    totalActivoActual += item.actual;
    totalActivoAnterior += item.anterior;
    if (diff > 0) totalAplicacion += diff;
    else if (diff < 0) totalOrigen += (-diff);
  } else {
    if (item.type === 'pasivo') {
      totalPasivoActual += item.actual;
      totalPasivoAnterior += item.anterior;
    } else {
      totalCapitalActual += item.actual;
      totalCapitalAnterior += item.anterior;
    }
    if (diff > 0) totalOrigen += diff;
    else if (diff < 0) totalAplicacion += (-diff);
  }
}

console.log('Total Activo Actual calculado:', totalActivoActual);
console.log('Total Activo Anterior calculado:', totalActivoAnterior);
console.log('Total Pasivo Actual calculado:', totalPasivoActual);
console.log('Total Pasivo Anterior calculado:', totalPasivoAnterior);
console.log('Total Capital Actual calculado:', totalCapitalActual);
console.log('Total Capital Anterior calculado:', totalCapitalAnterior);
console.log('Total Pasivo+Capital Actual:', totalPasivoActual + totalCapitalActual);
console.log('Total Pasivo+Capital Anterior:', totalPasivoAnterior + totalCapitalAnterior);
console.log('Cuadre Balance Actual:', totalActivoActual - (totalPasivoActual + totalCapitalActual));
console.log('Cuadre Balance Anterior:', totalActivoAnterior - (totalPasivoAnterior + totalCapitalAnterior));
console.log('--- EAF ---');
console.log('Total Origen:', totalOrigen);
console.log('Total Aplicacion:', totalAplicacion);
console.log('Diferencia EAF:', totalOrigen - totalAplicacion);
