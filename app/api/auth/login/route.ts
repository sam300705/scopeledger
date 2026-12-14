import { authenticate } from "@/features/auth/oidc";
export function GET(request: Request) { return authenticate(request, false); }
