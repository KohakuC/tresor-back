import type { IncomingHttpHeaders } from "node:http";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.ts";
import type { AuthSession } from "../types/auth.ts";

// Single entry point between Better Auth and the rest of the application.
// Better Auth reads the session cookie from the request headers.
// Returns null when there is no valid session.
export async function getAuthSession(headers: IncomingHttpHeaders): Promise<AuthSession | null> {
  const result = await auth.api.getSession({ headers: fromNodeHeaders(headers) });
  if (!result) {
    return null;
  }

  return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
    },
    session: {
      id: result.session.id,
      expiresAt: result.session.expiresAt,
    },
  };
}
