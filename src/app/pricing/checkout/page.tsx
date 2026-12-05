import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckoutClient } from "@/components/pricing/checkout-client";
import { getUserId } from "@/lib/auth";
import { loadUser } from "@/lib/quota";

export default async function CheckoutPage() {
  const uid = await getUserId();
  if (!uid) redirect("/login");
  const user = await loadUser(uid);
  if (!user) redirect("/login");
  return (
    <Suspense fallback={null}>
      <CheckoutClient userEmail={user.email} userName={user.name ?? user.email.split("@")[0]} />
    </Suspense>
  );
}
