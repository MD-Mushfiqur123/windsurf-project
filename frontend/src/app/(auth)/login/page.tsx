"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

import { AuthCard } from "../../../components/auth/AuthCard";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { useAuth } from "../../../hooks/useAuth";

const loginSchema = z.object({
  login: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
  remember_me: z.boolean().optional().default(false)
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode");
  const { login, forgotPassword } = useAuth();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      login: "",
      password: "",
      remember_me: false
    }
  });

  const forgotForm = useForm<{ email: string }>({
    resolver: zodResolver(z.object({ email: z.string().email() })),
    defaultValues: { email: "" }
  });

  const isForgot = mode === "forgot";

  const onSubmit = async (values: LoginValues) => {
    try {
      await login(values);
      router.push("/");
    } catch (e: any) {
      toast.error(e?.message ?? "Login failed");
    }
  };

  const onForgot = async (values: { email: string }) => {
    await forgotPassword(values.email);
  };

  return (
    <AuthCard title={isForgot ? "Forgot password" : "Sign in"} description={isForgot ? "Request a password reset link" : "Welcome back"}>
      {isForgot ? (
        <form onSubmit={forgotForm.handleSubmit(onForgot)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="you@example.com" {...forgotForm.register("email")} />
            {forgotForm.formState.errors.email && (
              <p className="text-sm text-red-600">{forgotForm.formState.errors.email.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full">
            Send reset link
          </Button>

          <div className="text-center text-sm text-slate-600">
            <Link href="/login" className="text-slate-900 underline underline-offset-4">
              Back to login
            </Link>
          </div>
        </form>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login">Username or Email</Label>
            <Input id="login" placeholder="octocat" {...form.register("login")} />
            {form.formState.errors.login && <p className="text-sm text-red-600">{form.formState.errors.login.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" {...form.register("password")} />
            {form.formState.errors.password && (
              <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full">
            Sign in
          </Button>

          <div className="flex items-center justify-between text-sm">
            <Link href="/register" className="text-slate-900 underline underline-offset-4">
              Create account
            </Link>
            <Link href="/login?mode=forgot" className="text-slate-900 underline underline-offset-4">
              Forgot password?
            </Link>
          </div>
        </form>
      )}
    </AuthCard>
  );
}
