import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";

/** Cookie-session Supabase client for server components and route handlers. */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Server components can't set cookies — middleware refreshes the session.
          }
        },
      },
    },
  );
}

/**
 * Local-dev bypass: with SENTINEL_DEV_OPERATOR_ID set AND the server running
 * in development, the console skips sign-in and acts as that operator.
 * Never active on production builds.
 */
export function devOperatorId(): string | null {
  if (process.env.NODE_ENV === "production") return null;
  return process.env.SENTINEL_DEV_OPERATOR_ID ?? null;
}

/** The signed-in operator, or null. */
export async function currentUser(): Promise<User | null> {
  const devId = devOperatorId();
  if (devId) {
    return { id: devId, email: "dev-operator@local" } as User;
  }
  const {
    data: { user },
  } = await (await supabaseServer()).auth.getUser();
  return user;
}
