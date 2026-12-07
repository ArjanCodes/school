import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { config } from "@/config";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { BillingButton } from "@/features/billing/components/billing-button";
import { SubscribeButton } from "@/features/billing/components/subscribe-button";
import { hasAccess } from "@/features/entitlements/core";
import { requireUser } from "@/lib/auth/rsc";

export default async function DashboardPage() {
  const { user } = await requireUser();
  const member = await hasAccess(user._id);

  return (
    <main className="container flex flex-col gap-6 py-10">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{config.name}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.stripeCustomerId && <BillingButton />}
          <LogoutButton />
        </div>
      </header>

      {member ? (
        <Card>
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>
              You have full access. Courses, exercises and the community will
              appear here.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Become a member</CardTitle>
            <CardDescription>
              Get access to every video lesson, quiz and exercise, and join the
              community.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SubscribeButton />
          </CardContent>
        </Card>
      )}
    </main>
  );
}
