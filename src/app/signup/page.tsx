import type { Metadata } from "next";
import { SignUpForm } from "@/components/account/SignUpForm";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a Rungly profile, track your PLC practice, and build a controls portfolio.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
