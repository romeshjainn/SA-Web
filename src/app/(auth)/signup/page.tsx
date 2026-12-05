import type { Metadata } from "next";
import { SignupFlow } from "@/shared/ui/auth/SignupFlow";

export const metadata: Metadata = { title: "Create your vault" };

export default function SignupPage() {
  return <SignupFlow />;
}
