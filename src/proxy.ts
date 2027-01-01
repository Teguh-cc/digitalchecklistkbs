import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Role } from "./lib/types";

const HOME_BY_ROLE: Record<Role, string> = {
  admin: "/admin",
  spv: "/spv",
  user: "/user",
};

export async function proxy(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  if (path === "/") {
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profile?.role) {
        return NextResponse.redirect(new URL(HOME_BY_ROLE[profile.role as Role], request.url));
      }
    }
    return response;
  }

  if (path.startsWith("/f/")) {
    return response; // halaman scan tetap memerlukan login yang dicek di client
  }

  if (!user && (path.startsWith("/admin") || path.startsWith("/spv") || path.startsWith("/user"))) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const role = profile?.role as Role | undefined;
    if (role) {
      const home = HOME_BY_ROLE[role];
      const allowedPrefix =
        role === "admin" ? "/admin" : role === "spv" ? "/spv" : "/user";
      if (!path.startsWith(allowedPrefix) && !path.startsWith("/f/")) {
        return NextResponse.redirect(new URL(home, request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
