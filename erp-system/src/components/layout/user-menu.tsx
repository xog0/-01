import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";

export async function UserMenu() {
  const user = await requireUser();

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm">{user.name}</span>
      <form action={logoutAction}>
        <Button type="submit" variant="outline" size="sm">
          <LogOut aria-hidden />
          تسجيل الخروج
        </Button>
      </form>
    </div>
  );
}
