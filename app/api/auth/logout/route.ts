import { logout } from "@/features/auth/oidc";
export function POST(request: Request) { return logout(request); }
