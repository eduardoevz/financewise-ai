'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
        <main className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                 <div className="mb-8">
                    <Link href="/dashboard" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-4">
                        <ArrowLeft size={16} />
                        Volver al Panel
                    </Link>
                    <div className="flex items-center gap-4">
                        <ShieldCheck className="w-10 h-10 text-primary" />
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">
                                Procesos Legales y Protección de Datos
                            </h1>
                            <p className="text-muted-foreground">
                                Tu confianza y seguridad son nuestra máxima prioridad.
                            </p>
                        </div>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Compromiso con la Privacidad</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-base">
                        <p>
                           Entendemos la naturaleza sensible de los datos financieros. En FinanceWise AI, hemos implementado medidas de seguridad de vanguardia para garantizar que tu información esté siempre protegida.
                        </p>
                         <ul className="list-disc pl-6 space-y-2">
                            <li><strong>Acceso y almacenamiento:</strong> Firebase Authentication gestiona el inicio de sesión. Firestore almacena los estados financieros y reportes. Las reglas de la aplicación restringen a cada usuario el acceso a sus propios documentos.</li>
                        </ul>
                    </CardContent>
                </Card>

                 <Card className="mt-8">
                    <CardHeader>
                        <CardTitle>Uso de la Inteligencia Artificial</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-base">
                        <p>
                           Nuestros modelos de inteligencia artificial se utilizan exclusivamente para procesar los datos que tú nos proporcionas y generar los análisis financieros solicitados.
                        </p>
                         <ul className="list-disc pl-6 space-y-2">
                            <li><strong>Diagnóstico:</strong> Si lo solicitas, la aplicación envía a Google Gemini las cuentas, las cifras y los indicadores calculados del reporte seleccionado.</li>
                            <li><strong>Extracción por foto:</strong> Si la solicitas, la aplicación envía a Gemini la imagen seleccionada. Puedes revisar y corregir las cuentas extraídas antes de guardarlas.</li>
                            <li><strong>Análisis y exportación:</strong> Puedes calcular y exportar sin solicitar un diagnóstico de Gemini.</li>
                        </ul>
                         <p>
                            Revisa el documento antes de enviarlo y retira los datos innecesarios para el análisis.
                        </p>
                    </CardContent>
                </Card>

            </div>
        </main>
    </div>
  );
}
