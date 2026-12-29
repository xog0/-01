import "server-only";

/**
 * Company details printed on invoices, from environment variables
 * (they belong to the deployment, not to the code).
 */
export function getCompany() {
  const clean = (v: string | undefined) => v?.trim() || null;
  return {
    name: clean(process.env.COMPANY_NAME) ?? "اسم الشركة",
    address: clean(process.env.COMPANY_ADDRESS),
    phone: clean(process.env.COMPANY_PHONE),
    taxNumber: clean(process.env.COMPANY_TAX_NUMBER),
  };
}
