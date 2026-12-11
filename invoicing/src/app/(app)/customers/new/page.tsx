import { PageHeader } from "@/components/ui";
import { CustomerForm } from "../customer-form";

export const metadata = { title: "عميل جديد" };

export default async function NewCustomerPage({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const { return_to } = await searchParams;
  return (
    <>
      <PageHeader title="عميل جديد" back="/customers" />
      <CustomerForm returnTo={return_to} />
    </>
  );
}
