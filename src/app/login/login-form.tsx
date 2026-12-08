'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { User, Lock, Building2 } from 'lucide-react';

import { auth } from '@/lib/firebase/config';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/loading-spinner';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const formSchema = z.object({
  email: z.string().email({ message: 'Introduce un correo válido.' }),
  password: z.string().min(1, { message: 'La contraseña es obligatoria.' }),
});

export function LoginForm() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Redirigir al dashboard si ya está autenticado
  useEffect(() => {
    if (user && !authLoading) {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);

      toast({
        title: 'Inicio de sesión exitoso',
        description: 'Bienvenido de nuevo a FinanceWise AI.',
      });
      router.replace('/dashboard');
    } catch (error: any) {
      let description = 'Las credenciales son incorrectas. Verifica tu correo y contraseña.';
      const code = error?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/user-not-found' ||
        code === 'auth/wrong-password'
      ) {
        description = 'Correo o contraseña incorrectos. Si aún no tienes cuenta, regístrate.';
      } else if (code === 'auth/too-many-requests') {
        description = 'Demasiados intentos fallidos. Por favor espera un momento e inténtalo de nuevo.';
      } else if (code === 'auth/network-request-failed') {
        description = 'Error de conexión. Verifica tu acceso a internet.';
      }

      toast({
        variant: 'destructive',
        title: 'Error al iniciar sesión',
        description,
      });
      console.error('Error al iniciar sesión:', error);
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-[360px] bg-card/95 border-border shadow-xl shadow-blue-500/5 rounded-2xl">
      <CardHeader className="space-y-1.5 text-center pb-3 pt-6">
        <div className="flex justify-center">
          <Building2 className="w-7 h-7 text-primary mb-1" />
        </div>
        <CardTitle className="text-xl font-bold tracking-tight text-foreground">
          Bienvenido de nuevo
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Ingresa tus credenciales para acceder a tu panel
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5 sm:px-6 pb-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
          {/* CORREO / USUARIO */}
          <div className="space-y-1">
            <div className="flex items-stretch rounded-lg overflow-hidden border border-input bg-background focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-all shadow-sm">
              <div className="w-10 bg-muted/60 flex items-center justify-center text-muted-foreground border-r border-border shrink-0">
                <User className="w-4 h-4" />
              </div>
              <input
                type="email"
                placeholder="Correo electrónico"
                {...form.register('email')}
                className="flex-1 px-3 py-2 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm font-medium outline-none"
                autoComplete="email"
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-[11px] text-destructive pl-1">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          {/* CONTRASEÑA */}
          <div className="space-y-1">
            <div className="flex items-stretch rounded-lg overflow-hidden border border-input bg-background focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition-all shadow-sm">
              <div className="w-10 bg-muted/60 flex items-center justify-center text-muted-foreground border-r border-border shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                placeholder="••••••••"
                {...form.register('password')}
                className="flex-1 px-3 py-2 bg-transparent text-foreground placeholder:text-muted-foreground text-xs sm:text-sm font-medium outline-none tracking-wider"
                autoComplete="current-password"
              />
            </div>
            {form.formState.errors.password && (
              <p className="text-[11px] text-destructive pl-1">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {/* BOTÓN INICIAR SESIÓN */}
          <Button
            type="submit"
            disabled={loading}
            className="w-full h-10 text-xs sm:text-sm font-semibold tracking-wide uppercase bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 transition-all active:scale-[0.99] mt-2"
          >
            {loading ? <LoadingSpinner className="mr-2 h-4 w-4" /> : null}
            INICIAR SESIÓN
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex justify-center text-xs pb-6 pt-0">
        <p className="text-muted-foreground">
          ¿No tienes una cuenta?{' '}
          <Link
            href="/register"
            className="font-semibold text-primary hover:underline"
          >
            Regístrate
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
