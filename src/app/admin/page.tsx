import { redirect } from "next/navigation";

/**
 * `/admin` has no content of its own. The destination calls `requireAdmin()`,
 * so non-admins still get a 404 there.
 */
export default function AdminPage() {
  redirect("/admin/products");
}
