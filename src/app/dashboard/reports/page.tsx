'use client';

/**
 * ============================================================================
 * HISTORIAL DE REPORTES FINANCIEROS (REPORTS HISTORY)
 * ============================================================================
 * 
 * GUIA SENCILLA:
 * En esta pantalla el usuario puede ver la lista de todos los reportes y
 * analisis financieros que ha generado en el sistema, abrirlos con un clic
 * o eliminarlos si ya no los necesita.
 */

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { getReportsForUser, deleteReport, deleteAllReportsForUser } from '@/lib/firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/loading-spinner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ArrowLeft, FileClock, Files, PlusCircle, Trash2, LayoutDashboard } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';

interface Report {
  id: string;
  fechaCreacion?: Timestamp;
  metadatos?: {
    titulo?: string;
    empresa?: string;
    fechaCreacion?: Timestamp;
    totalModulos?: number;
    resumenEjecutivo?: {
      perfilCorporativo?: string;
      saludFinanciera?: string;
    };
  };
  [key: string]: any;
}

function ReportsContent() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingAll, setDeletingAll] = useState(false);
  const [isDeletingAllOpen, setIsDeletingAllOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sessionReportId, setSessionReportId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('lastAnalysisReportId');
        if (stored) setSessionReportId(stored);
      } catch (e) {
        // Ignorar error de acceso a storage
      }
    }
  }, []);

  const returnReportId = searchParams.get('returnReportId') || sessionReportId;

  // Carga los reportes guardados del usuario actual
  const fetchReports = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const data = await getReportsForUser(user.uid);
      setReports(data);
    } catch (err: any) {
      console.error(err);
      toast({
        variant: 'destructive',
        title: 'Error al cargar reportes',
        description: err.message || 'No se pudieron cargar los reportes guardados.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchReports();
    }
  }, [user]);

  // Elimina todos los reportes del usuario
  const handleDeleteAll = async () => {
    if (!user) return;
    try {
      setDeletingAll(true);
      await deleteAllReportsForUser(user.uid);
      setReports([]);
      setIsDeletingAllOpen(false);
      toast({
        title: 'Historial eliminado',
        description: 'Se han eliminado todos los reportes de tu cuenta.',
      });
    } catch (err: any) {
      console.error(err);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: err.message || 'No se pudo eliminar el historial.',
      });
    } finally {
      setDeletingAll(false);
    }
  };

  // Elimina un solo reporte seleccionado
  const handleDeleteSingle = async (reportId: string) => {
    if (!user) return;
    try {
      setDeletingId(reportId);
      await deleteReport(user.uid, reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      toast({
        title: 'Reporte eliminado',
        description: 'El reporte seleccionado fue eliminado correctamente.',
      });
    } catch (err: any) {
      console.error(err);
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: err.message || 'No se pudo eliminar el reporte.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  // Formato en espanol para la fecha de creacion
  const formatDate = (timestamp?: Timestamp | null) => {
    if (!timestamp) return 'Fecha no disponible';
    return timestamp.toDate().toLocaleString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const targetBackAnalysisId = returnReportId || (reports.length > 0 ? reports[0].id : null);
  
  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <LoadingSpinner className="h-12 w-12 text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          {/* Navegacion y encabezado */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-5">
              {targetBackAnalysisId ? (
                <Link
                  href={`/dashboard/analysis?reportId=${targetBackAnalysisId}`}
                  className="inline-flex items-center gap-2 font-bold text-xs sm:text-sm text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 px-3.5 py-2 rounded-xl border border-blue-200/80 dark:border-blue-800/60 transition-all shadow-xs"
                >
                  <ArrowLeft size={16} />
                  <span>Volver al Analisis</span>
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <ArrowLeft size={16} />
                  <span>Volver al Panel</span>
                </Link>
              )}

              {targetBackAnalysisId && (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 rounded-lg hover:bg-muted"
                >
                  <LayoutDashboard size={14} />
                  <span>Panel Principal</span>
                </Link>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
                <Files className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Historial de Reportes</h1>
                <p className="text-sm text-muted-foreground mt-0.5">Consulta y gestiona todos tus analisis financieros generados.</p>
              </div>
            </div>
          </div>

          {/* Tabla de reportes guardados */}
          <Card className="rounded-3xl border-border/80 shadow-xs overflow-hidden">
            <CardHeader className="border-b border-border/50 bg-card/50">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <CardTitle className="text-lg font-bold">Mis Reportes</CardTitle>
                  <CardDescription className="text-xs">
                    {reports.length > 0
                      ? `Tienes ${reports.length} ${reports.length === 1 ? 'analisis guardado' : 'analisis guardados'}.`
                      : 'Aqui encontraras la lista de todos los analisis que has realizado.'}
                  </CardDescription>
                </div>
                {reports.length > 0 && (
                  <AlertDialog open={isDeletingAllOpen} onOpenChange={setIsDeletingAllOpen}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm" className="gap-2 rounded-xl text-xs font-semibold self-start sm:self-auto" disabled={deletingAll}>
                        <Trash2 className="h-4 w-4" />
                        {deletingAll ? 'Eliminando...' : 'Eliminar Todo el Historial'}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-2xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Eliminar todo el historial?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta accion eliminara de forma permanente todos los <strong>{reports.length}</strong> reportes y analisis generados. No podras recuperarlos.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={deletingAll} className="rounded-xl">Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault();
                            handleDeleteAll();
                          }}
                          disabled={deletingAll}
                          className="bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl"
                        >
                          {deletingAll ? 'Eliminando...' : 'Si, eliminar todo'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {reports.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-b border-border/50 bg-muted/20">
                      <TableHead className="font-bold text-xs uppercase text-muted-foreground pl-6">Fecha de Creacion</TableHead>
                      <TableHead className="font-bold text-xs uppercase text-muted-foreground hidden sm:table-cell">Estado</TableHead>
                      <TableHead className="text-right font-bold text-xs uppercase text-muted-foreground pr-6">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => (
                      <TableRow key={report.id} className="hover:bg-muted/30 transition-colors border-b border-border/40">
                        <TableCell className="font-medium text-sm pl-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 shrink-0">
                              <FileClock className="h-4 w-4" />
                            </div>
                            <div>
                              <span className="font-bold text-foreground block text-sm">
                                {report.metadatos?.titulo ? `${report.metadatos.titulo} — ${formatDate(report.metadatos?.fechaCreacion || report.fechaCreacion)}` : formatDate(report.fechaCreacion)}
                              </span>
                              <span className="text-[11px] text-muted-foreground font-mono">
                                {report.metadatos?.resumenEjecutivo?.perfilCorporativo ? `${report.metadatos.resumenEjecutivo.perfilCorporativo} • ` : ''}ID: {report.id.substring(0, 12)}...
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell py-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {report.metadatos?.totalModulos || 12} Módulos Listos
                          </span>
                        </TableCell>
                        <TableCell className="text-right pr-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Button asChild size="sm" className="rounded-xl font-bold text-xs h-9 bg-[#1d4ed8] hover:bg-[#1e40af] text-white shadow-xs px-4">
                              <Link href={`/dashboard/analysis?reportId=${report.id}`}>
                                Ver Analisis
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-9 w-9 rounded-xl"
                              onClick={() => handleDeleteSingle(report.id)}
                              title="Eliminar este reporte"
                              disabled={deletingId === report.id}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 px-4">
                    <FileClock className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-semibold">No has generado ningun reporte todavia</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Empieza por cargar tus datos financieros para crear tu primer analisis.
                    </p>
                    <Button asChild className="mt-6 rounded-xl font-bold">
                        <Link href="/dashboard">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Crear nuevo reporte
                        </Link>
                    </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-background">
        <LoadingSpinner className="h-12 w-12 text-primary" />
      </div>
    }>
      <ReportsContent />
    </Suspense>
  );
}
