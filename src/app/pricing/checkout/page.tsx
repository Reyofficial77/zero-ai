import { and, desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { CheckoutClient } from "@/components/pricing/checkout-client";
import { authDb, paymentInvoices } from "@/db/auth";
import { getUserId } from "@/lib/auth";
import { expireInvoiceIfPastDue, serializeInvoice } from "@/lib/billing";
import { getPaidPlanFromDb } from "@/lib/plans-db";
import { loadUser } from "@/lib/quota";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const uid = await getUserId();
  if (!uid) redirect("/login");

  const user = await loadUser(uid);
  if (!user) redirect("/login");

  const resolvedParams = await searchParams;
  const targetPlan = resolvedParams.plan === "pro_max" ? "pro_max" : "pro";

  const dbPlan = await getPaidPlanFromDb(targetPlan);
  if (!dbPlan) redirect("/pricing");

  const [latestUnpaid] = await authDb()
    .select()
    .from(paymentInvoices)
    .where(
      and(
        eq(paymentInvoices.userId, user.id),
        eq(paymentInvoices.targetPlan, targetPlan),
        eq(paymentInvoices.status, "UNPAID"),
      ),
    )
    .orderBy(desc(paymentInvoices.createdAt))
    .limit(1);

  let initialInvoice = null;
  if (latestUnpaid) {
    const checked = await expireInvoiceIfPastDue(latestUnpaid);
    if (checked.status === "UNPAID") {
      initialInvoice = serializeInvoice(checked);
    }
  }

  return (
    <CheckoutClient
      plan={{
        id: targetPlan,
        name: dbPlan.name,
        priceUsd: dbPlan.priceUsd,
        priceIdr: dbPlan.priceIdr,
        credits: dbPlan.credits,
      }}
      userEmail={user.email}
      defaultCustomerName={user.name ?? ""}
      initialInvoice={initialInvoice}
    />
  );
}
