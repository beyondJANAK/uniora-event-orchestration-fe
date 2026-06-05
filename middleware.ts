import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // Client-side auth guard lives in (dashboard)/layout.tsx
  // This middleware is a placeholder for cookie-based auth if you switch later
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
