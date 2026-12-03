import { redirect } from "next/navigation";
import { VerifyCodeForm } from "@/features/auth/components/verify-code-form";
import { redirectIfAuthenticated } from "@/lib/auth/rsc";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  await redirectIfAuthenticated();
  const { email } = await searchParams;
  if (!email) {
    redirect("/auth/login");
  }
  return <VerifyCodeForm email={email} />;
}
