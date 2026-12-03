import { LoginForm } from "@/features/auth/components/login-form";
import { redirectIfAuthenticated } from "@/lib/auth/rsc";

export default async function LoginPage() {
  await redirectIfAuthenticated();
  return <LoginForm />;
}
