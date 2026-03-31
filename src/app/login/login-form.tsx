"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles, Shirt } from "lucide-react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { loginAction, type LoginInput } from "./actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.email("Masukkan email yang valid").trim(),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter")
    .max(100, "Password terlalu panjang"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const [isPending, startTransition] = useTransition();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    startTransition(async () => {
      const result = await loginAction(values as LoginInput);

      if (result?.error) {
        toast.error(result.error);
      }
    });
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-2xl border border-border/70 bg-card shadow-sm">
          <Shirt className="size-8 text-foreground" />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3 py-1 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase backdrop-blur">
          <Sparkles className="size-3.5" />
          Laundry POS
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground">
          Selamat datang kembali
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          Masuk untuk mengelola order, pelanggan, dan operasional laundry dari
          satu dashboard.
        </p>
      </div>

      <Card className="border-border/70 bg-card/95 shadow-xl shadow-black/5 backdrop-blur">
        <CardHeader className="space-y-1.5">
          <CardTitle>Login ke akun Anda</CardTitle>
          <CardDescription>
            Gunakan email dan password Supabase Auth Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="nama@laundrypos.id"
                autoComplete="email"
                aria-invalid={!!form.formState.errors.email}
                disabled={isPending}
                {...form.register("email")}
              />
              {form.formState.errors.email ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Masukkan password"
                autoComplete="current-password"
                aria-invalid={!!form.formState.errors.password}
                disabled={isPending}
                {...form.register("password")}
              />
              {form.formState.errors.password ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <Button className="h-10 w-full" disabled={isPending} type="submit">
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Memproses login...
                </>
              ) : (
                "Masuk ke Dashboard"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
