"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, ShieldCheck, Loader2, ArrowLeft } from "lucide-react";
import { useLogoUrl } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function AdminLoginPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const logoUrl = useLogoUrl();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await res.json();
      if (result.success) {
        toast.success("Welcome back, Admin!");
        window.location.href = "/admin";
      } else {
        toast.error(result.error || "Login failed. Please check your credentials.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-primary px-4 py-10">
      {/* Subtle ambient gold glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-accent/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-md">
        {/* Exact Frontend Brand Logo */}
        <div className="mb-7 flex flex-col items-center">
          <div className="relative h-24 w-56 overflow-hidden">
            <img
              src={logoUrl}
              alt="alrakib.com"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-accent ring-1 ring-accent/30">
            Admin Console
          </span>
        </div>

        <div className="rounded-2xl border border-primary-foreground/15 bg-card p-7 shadow-2xl sm:p-8">
          {/* Header */}
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-accent shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Admin Sign In
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Sign in to manage alrakib.com orders, products &amp; settings
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold">
                Admin Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@alrakib.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl"
                required
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-semibold">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>

            <Button
              type="submit"
              className="mt-2 h-11 w-full rounded-xl bg-accent font-bold text-accent-foreground shadow-sm hover:bg-accent/90"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  Sign In to Dashboard
                </>
              )}
            </Button>
          </form>

          {/* Back to site */}
          <div className="mt-6 border-t border-border/60 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to alrakib.com
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
