import { PERMISSIONS, type Permission } from "@/lib/auth/permissions";

const isPermission = (key: string): key is Permission => Object.hasOwn(PERMISSIONS, key);

/**
 * Cleans a selection of permissions: drops unknown keys and duplicates, and
 * adds "<module>.read" whenever any other action of that module is chosen
 * (creating invoices without being able to see them makes no sense).
 */
export function normalizePermissions(keys: string[]): Permission[] {
  const chosen = new Set(keys.filter(isPermission));
  for (const key of [...chosen]) {
    const read = `${key.split(".")[0]}.read`;
    if (isPermission(read)) chosen.add(read);
  }
  return (Object.keys(PERMISSIONS) as Permission[]).filter((k) => chosen.has(k));
}
