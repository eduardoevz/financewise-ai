'use client';

import { useState, useCallback, useMemo } from 'react';
import { useForm, FormProvider, useFieldArray, Controller, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import * as XLSX from 'xlsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Calculator,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
  XCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Layers,
  ArrowRightLeft,
  Sparkles
} from 'lucide-react';
import { LoadingSpinner } from '@/components/loading-spinner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { slugify } from '@/lib/finance-accounts';
import { parseWorkbookStatements } from '@/lib/excel-statement-parser';
import { sanitizeFinancialNumber } from '@/lib/financial-sanitizer';
import { standardizeFinancialStatements } from '@/lib/financial-standardizer';
import { auditFinancialModel, type FinancialAuditReport } from '@/lib/financial-audit';
import { useAuth } from '@/hooks/use-auth';
import { saveFinancialData } from '@/lib/firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const parseFinancialNumber = sanitizeFinancialNumber;

const accountSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido.'),
  periodoActual: z.preprocess(
    (val) => {
      if (val === null || val === undefined || String(val).trim() === '') return 0;
      if (typeof val === 'number') return isNaN(val) ? 0 : val;
      return parseFinancialNumber(val);
    },
    z.number({ invalid_type_error: 'Debe ser un número' }).optional().default(0)
  ),
  periodoAnterior: z.preprocess(
    (val) => {
      if (val === null || val === undefined || String(val).trim() === '') return 0;
      if (typeof val === 'number') return isNaN(val) ? 0 : val;
      return parseFinancialNumber(val);
    },
    z.number({ invalid_type_error: 'Debe ser un número' }).optional().default(0)
  ),
});

const formSchema = z.object({
  balanceSheet: z.array(accountSchema),
  incomeStatement: z.array(accountSchema),
});

type FormData = z.infer<typeof formSchema>;


const DataTable = ({
  name,
  title,
  onMoveToOther
}: {
  name: 'balanceSheet' | 'incomeStatement',
  title: string,
  onMoveToOther?: (index: number) => void
}) => {
  const { control } = useFormContext<FormData>();
  const { fields, remove, append } = useFieldArray({ control, name });
  const otherStatementName = name === 'balanceSheet' ? 'Estado de Resultados' : 'Balance General';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-lg text-foreground">{title}</h3>
          <Badge variant="outline">{fields.length} {fields.length === 1 ? 'cuenta' : 'cuentas'}</Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ name: '', periodoActual: 0, periodoAnterior: 0 })}
        >
          <Plus className="h-4 w-4 mr-1" />
          Agregar Cuenta
        </Button>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="font-bold text-foreground">Cuenta</TableHead>
              <TableHead className="w-[180px] text-right font-bold text-foreground">Periodo Actual</TableHead>
              <TableHead className="w-[180px] text-right font-bold text-foreground">Periodo Anterior</TableHead>
              <TableHead className="w-[100px] text-center font-bold text-foreground">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((field, index) => (
              <TableRow key={field.id} className="hover:bg-muted/20">
                <TableCell>
                  <Controller
                    name={`${name}.${index}.name`}
                    control={control}
                    render={({ field }) => (
                      <Input {...field} placeholder="Nombre de la cuenta" className="font-medium" />
                    )}
                  />
                </TableCell>
                <TableCell>
                  <Controller
                    name={`${name}.${index}.periodoActual`}
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        type="number"
                        step="any"
                        placeholder="0.00"
                        className="text-right"
                        onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                        value={field.value ?? ''}
                      />
                    )}
                  />
                </TableCell>
                <TableCell>
                  <Controller
                    name={`${name}.${index}.periodoAnterior`}
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        type="number"
                        step="any"
                        placeholder="0.00"
                        className="text-right"
                        onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                        value={field.value ?? ''}
                      />
                    )}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    {onMoveToOther && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        title={`Mover a ${otherStatementName}`}
                        onClick={() => onMoveToOther(index)}
                      >
                        <ArrowRightLeft className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      onClick={() => remove(index)}
                      title="Eliminar cuenta"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {fields.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                  No hay datos en esta hoja o no se pudieron leer. Puedes agregar cuentas manualmente con el botón superior.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};


export default function ExcelUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [showData, setShowData] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();

  const methods = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      balanceSheet: [],
      incomeStatement: [],
    },
  });

  const { handleSubmit, reset, watch, getValues, setValue } = methods;

  const watchedBalance = watch('balanceSheet');
  const watchedIncome = watch('incomeStatement');

  // Move account row between Balance Sheet and Income Statement
  const handleMoveRow = (from: 'balanceSheet' | 'incomeStatement', index: number) => {
    const currentFrom = getValues(from) || [];
    const currentTo = getValues(from === 'balanceSheet' ? 'incomeStatement' : 'balanceSheet') || [];
    const itemToMove = currentFrom[index];
    if (!itemToMove) return;

    const newFrom = currentFrom.filter((_, idx) => idx !== index);
    const newTo = [...currentTo, itemToMove];

    setValue(from, newFrom);
    setValue(from === 'balanceSheet' ? 'incomeStatement' : 'balanceSheet', newTo);

    toast({
      title: 'Cuenta reclasificada',
      description: `"${itemToMove.name}" se movió a ${from === 'balanceSheet' ? 'Estado de Resultados' : 'Balance General'}.`,
    });
  };

  // Compute Standardized Model and Audit Diagnostic in real-time
  const { standardizedModel, auditReport } = useMemo(() => {
    if (!watchedBalance && !watchedIncome) {
      return { standardizedModel: null, auditReport: null };
    }

    const bsActual: Record<string, number> = {};
    const bsAnterior: Record<string, number> = {};
    const isActual: Record<string, number> = {};
    const isAnterior: Record<string, number> = {};

    (watchedBalance || []).forEach((item) => {
      if (!item.name || !item.name.trim()) return;
      const slug = slugify(item.name);
      if (!slug) return;
      bsActual[slug] = (bsActual[slug] || 0) + parseFinancialNumber(item.periodoActual);
      bsAnterior[slug] = (bsAnterior[slug] || 0) + parseFinancialNumber(item.periodoAnterior);
    });

    (watchedIncome || []).forEach((item) => {
      if (!item.name || !item.name.trim()) return;
      const slug = slugify(item.name);
      if (!slug) return;
      isActual[slug] = (isActual[slug] || 0) + parseFinancialNumber(item.periodoActual);
      isAnterior[slug] = (isAnterior[slug] || 0) + parseFinancialNumber(item.periodoAnterior);
    });

    const model = standardizeFinancialStatements({
      balanceSheet: { periodoActual: bsActual, periodoAnterior: bsAnterior },
      incomeStatement: { periodoActual: isActual, periodoAnterior: isAnterior }
    });

    const audit = auditFinancialModel(model);

    return { standardizedModel: model, auditReport: audit };
  }, [watchedBalance, watchedIncome]);

  // La lectura (hojas, secciones y clasificacion) vive en src/lib/excel-statement-parser.ts
  const parseWorkbook = (workbook: XLSX.WorkBook) => parseWorkbookStatements(workbook);

  const parseFile = (fileToParse: File) => {
    setParsing(true);
    setShowData(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result as ArrayBuffer;
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

        const { balanceRows, incomeRows } = parseWorkbook(workbook);

        reset({
          balanceSheet: balanceRows,
          incomeStatement: incomeRows,
        });

        if (balanceRows.length > 0 || incomeRows.length > 0) {
          toast({
            title: 'Archivo leído exitosamente',
            description: `Se detectaron ${balanceRows.length} cuentas en Balance General y ${incomeRows.length} en Estado de Resultados.`,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'No se detectaron datos',
            description: 'No pudimos extraer cuentas del archivo. Verifica que las columnas contengan cuentas y periodos.',
          });
        }
      } catch (error) {
        console.error('Error parsing file:', error);
        toast({
          variant: 'destructive',
          title: 'Error al leer el archivo',
          description: 'El formato del archivo podría ser incorrecto o estar protegido.',
        });
      } finally {
        setParsing(false);
      }
    };

    reader.onerror = () => {
      setParsing(false);
      toast({
        variant: 'destructive',
        title: 'Error de Lectura',
        description: 'No se pudo leer el archivo.',
      });
    };

    reader.readAsArrayBuffer(fileToParse);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      const validExtensions = ['.xlsx', '.xls', '.csv'];
      const isValid = validExtensions.some(ext => selectedFile.name.toLowerCase().endsWith(ext));
      if (isValid) {
        setFile(selectedFile);
        parseFile(selectedFile);
      } else {
        toast({
          variant: 'destructive',
          title: 'Archivo no válido',
          description: 'Por favor, sube un archivo .xlsx, .xls o .csv.',
        });
      }
    }
  };

  const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0];
    if (droppedFile) {
      const validExtensions = ['.xlsx', '.xls', '.csv'];
      const isValid = validExtensions.some(ext => droppedFile.name.toLowerCase().endsWith(ext));
      if (isValid) {
        setFile(droppedFile);
        parseFile(droppedFile);
      } else {
        toast({
          variant: 'destructive',
          title: 'Archivo no válido',
          description: 'Por favor, sube un archivo .xlsx, .xls o .csv.',
        });
      }
    }
  }, []);

  const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const getFinancialData = (data: FormData) => {
    const bsActual: Record<string, number> = {};
    const bsAnterior: Record<string, number> = {};
    const isActual: Record<string, number> = {};
    const isAnterior: Record<string, number> = {};

    // Cada cuenta se guarda en la tabla donde aparece en pantalla (Balance o Resultados).
    // NO se vuelve a reclasificar por nombre: la ubicacion ya viene de la hoja/seccion del
    // Excel y el usuario puede corregirla con el boton "Mover". Reclasificar aqui hacia que
    // cuentas de balance (ej. "Inventario", "Pasivos por arrendamientos") se perdieran.
    data.balanceSheet.forEach((item) => {
      if (!item.name || !item.name.trim()) return;
      const slug = slugify(item.name);
      if (!slug) return;
      bsActual[slug] = (bsActual[slug] || 0) + parseFinancialNumber(item.periodoActual);
      bsAnterior[slug] = (bsAnterior[slug] || 0) + parseFinancialNumber(item.periodoAnterior);
    });

    data.incomeStatement.forEach((item) => {
      if (!item.name || !item.name.trim()) return;
      const slug = slugify(item.name);
      if (!slug) return;
      isActual[slug] = (isActual[slug] || 0) + parseFinancialNumber(item.periodoActual);
      isAnterior[slug] = (isAnterior[slug] || 0) + parseFinancialNumber(item.periodoAnterior);
    });

    return {
      balanceSheet: {
        periodoActual: bsActual,
        periodoAnterior: bsAnterior,
      },
      incomeStatement: {
        periodoActual: isActual,
        periodoAnterior: isAnterior,
      },
    };
  };

  const onSubmit = async (data: FormData) => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Error de autenticación' });
      return;
    }
    setLoading(true);
    try {
      const financialData = getFinancialData(data);

      const hasBalanceData =
        Object.keys(financialData.balanceSheet.periodoActual).length > 0 ||
        Object.keys(financialData.balanceSheet.periodoAnterior).length > 0;
      const hasIncomeData =
        Object.keys(financialData.incomeStatement.periodoActual).length > 0 ||
        Object.keys(financialData.incomeStatement.periodoAnterior).length > 0;

      if (!hasBalanceData && !hasIncomeData) {
        toast({
          variant: 'destructive',
          title: 'Datos Vacíos',
          description: 'No se encontraron datos para analizar. Revisa tu archivo Excel.',
        });
        setLoading(false);
        return;
      }

      const reportId = await saveFinancialData(user.uid, financialData);
      toast({ title: 'Datos guardados', description: 'Iniciando análisis financiero con IA.' });
      router.push(`/dashboard/analysis?reportId=${reportId}`);
    } catch (e) {
      console.error('Error saving data: ', e);
      toast({ variant: 'destructive', title: 'Error al guardar', description: 'No se pudieron guardar los datos.' });
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setShowData(false);
    reset({ balanceSheet: [], incomeStatement: [] });
  };

  return (
    <FormProvider {...methods}>
      <div className="min-h-screen bg-background text-foreground">
        <main className="p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-4"
              >
                <ArrowLeft size={16} />
                Volver al Panel
              </Link>
              <div className="flex items-center gap-4">
                <FileSpreadsheet className="w-10 h-10 text-primary" />
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Carga con Excel</h1>
                  <p className="text-muted-foreground">
                    Sube tu Balance General y Estado de Resultados en formato .xlsx, .xls o .csv con mapeo semántico y diagnóstico automático.
                  </p>
                </div>
              </div>
            </div>

            <Card>
              <form onSubmit={handleSubmit(onSubmit)}>
                <CardHeader>
                  <CardTitle>Paso 1: Sube tu archivo</CardTitle>
                  <CardDescription>
                    Arrastra o selecciona tu archivo de Excel. Nuestro motor de ingestión detecta automáticamente formatos de columnas, nombres alternativos, códigos y signos contables.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {!file ? (
                    <div
                      onDrop={onDrop}
                      onDragOver={onDragOver}
                      className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-muted rounded-lg cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => document.getElementById('file-upload')?.click()}
                    >
                      <Upload className="w-12 h-12 text-muted-foreground mb-4" />
                      <p className="text-lg font-semibold">Arrastra y suelta tu archivo aquí</p>
                      <p className="text-sm text-muted-foreground mt-1">o haz clic para seleccionar (.xlsx, .xls, .csv)</p>
                      <Input
                        id="file-upload"
                        type="file"
                        className="hidden"
                        accept=".xlsx, .xls, .csv"
                        onChange={handleFileChange}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                      <div className="flex items-center gap-3">
                        <FileSpreadsheet className="w-8 h-8 text-primary" />
                        <div>
                          <p className="font-medium">{file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(file.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={handleClear}>
                        <XCircle className="w-5 h-5 text-destructive" />
                      </Button>
                    </div>
                  )}
                </CardContent>

                {showData && (
                  <CardContent className="space-y-6">
                    <div>
                      <CardTitle className="mb-2">Paso 2: Diagnóstico y Verificación de Cuentas</CardTitle>
                      <CardDescription>
                        Revisa la asignación automática. Si una cuenta pertenece al otro estado, usa el botón de reclasificación <ArrowRightLeft className="inline h-3.5 w-3.5 text-primary" /> para moverla al instante.
                      </CardDescription>
                    </div>

                    {/* Financial Audit Diagnostic Summary Banner */}
                    {auditReport && (
                      <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            {auditReport.isValid ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            ) : (
                              <AlertTriangle className="h-5 w-5 text-amber-500" />
                            )}
                            <div>
                              <h4 className="text-sm font-bold text-foreground">
                                {auditReport.isValid
                                  ? 'Estructura Financiera Completa para Análisis'
                                  : 'Diagnóstico de Integridad Financiera'}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {auditReport.summary.totalWarnings === 0
                                  ? 'Todas las partidas clave para DuPont, Punto de Equilibrio y Apalancamiento están disponibles.'
                                  : `Se identificaron ${auditReport.summary.totalWarnings} observaciones sobre la completitud de las cuentas.`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge variant={auditReport.balanceBalanceSquare.periodoActual.isCuadrado ? 'outline' : 'destructive'} className="text-xs">
                              {auditReport.balanceBalanceSquare.periodoActual.isCuadrado
                                ? '✓ Balance Cuadrado'
                                : `⚠️ Dif. Balance: $${auditReport.balanceBalanceSquare.periodoActual.diferencia.toLocaleString('es-ES')}`}
                            </Badge>
                          </div>
                        </div>

                        {/* Warnings List */}
                        {auditReport.warnings.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-border/60">
                            {auditReport.warnings.map((w) => (
                              <div key={w.id} className="flex items-start gap-2 text-xs p-2.5 rounded-lg bg-background border">
                                {w.severity === 'error' ? (
                                  <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                                ) : w.severity === 'warning' ? (
                                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                                ) : (
                                  <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                                )}
                                <div className="space-y-0.5">
                                  <span className="font-semibold text-foreground">[{w.moduleTitle}] {w.message}</span>
                                  <p className="text-muted-foreground text-[11px]">{w.remedy}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {parsing ? (
                      <div className="flex items-center justify-center gap-3 p-12 border rounded-lg">
                        <LoadingSpinner />
                        <p className="text-muted-foreground">Leyendo y estandarizando cuentas de tu archivo Excel...</p>
                      </div>
                    ) : (
                      <Tabs defaultValue="balance">
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger value="balance" className="flex items-center gap-2">
                            Balance General
                            <Badge variant="secondary" className="text-xs">
                              {watchedBalance?.length ?? 0}
                            </Badge>
                          </TabsTrigger>
                          <TabsTrigger value="income" className="flex items-center gap-2">
                            Estado de Resultados
                            <Badge variant="secondary" className="text-xs">
                              {watchedIncome?.length ?? 0}
                            </Badge>
                          </TabsTrigger>
                        </TabsList>
                        <TabsContent value="balance" className="pt-6">
                          <DataTable
                            name="balanceSheet"
                            title="Balance General Extraído"
                            onMoveToOther={(index) => handleMoveRow('balanceSheet', index)}
                          />
                        </TabsContent>
                        <TabsContent value="income" className="pt-6">
                          <DataTable
                            name="incomeStatement"
                            title="Estado de Resultados Extraído"
                            onMoveToOther={(index) => handleMoveRow('incomeStatement', index)}
                          />
                        </TabsContent>
                      </Tabs>
                    )}
                  </CardContent>
                )}

                <CardFooter className="flex justify-end pt-4">
                  <Button type="submit" disabled={loading || parsing || !file}>
                    {loading && <LoadingSpinner className="mr-2" />}
                    <span>Guardar y Analizar</span>
                    <Calculator size={16} className="ml-2" />
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </div>
        </main>
      </div>
    </FormProvider>
  );
}
