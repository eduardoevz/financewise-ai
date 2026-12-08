import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6 py-16">
      <div className="max-w-2xl space-y-6">
        <p className="font-semibold text-primary">FinanceWise AI</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">De tus estados financieros a una decisión clara</h1>
        <p className="text-lg text-muted-foreground">Compara dos períodos, explica qué cambió y comparte el informe.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/demo" className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Probar demo</Link>
          <Link href="/login" className="rounded-lg border px-5 py-3 font-semibold">Iniciar sesión</Link>
        </div>
      </div>
    </main>
  );
}
