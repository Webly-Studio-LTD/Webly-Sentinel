import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";

/** Cookie-session Supabase client for server components and route handlers. */
export function supabaseServer() {
  const store = cookies();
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

/** The signed-in operator, or null. */
export async function currentUser(): Promise<User | null> {
  const {
    data: { user },
  } = await supabaseServer().auth.getUser();
  return user;
}
