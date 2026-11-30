import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthCard title="Sign in to Vault" description="Enter your password. You'll unlock your vault next.">
          <AuthFormSkeleton />
        </AuthCard>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
