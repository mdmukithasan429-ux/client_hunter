import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { Suspense } from "react";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your ClientHunter AI workspace to discover, verify, and manage B2B leads.",
  alternates: { canonical: "/signin" },
  robots: { index: false, follow: true },
};

export default function SignInPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}><SignInForm /></Suspense>
    </AuthShell>
  );
}
