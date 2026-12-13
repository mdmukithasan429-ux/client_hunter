import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { Suspense } from "react";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a free ClientHunter AI account and start discovering verified B2B leads in minutes.",
  alternates: { canonical: "/signup" },
  robots: { index: false, follow: true },
};

export default function SignUpPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}><SignUpForm /></Suspense>
    </AuthShell>
  );
}
