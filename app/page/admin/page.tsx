import { redirect } from "next/navigation";

export default function LegacyAdminPage(): never {
  redirect("/admin");
}