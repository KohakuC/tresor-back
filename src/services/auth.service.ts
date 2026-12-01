import type { IncomingHttpHeaders } from "node:http";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.ts";

// Renvoie la session de l'utilisateur connecté, ou null s'il n'est pas connecté.
// Better Auth lit le cookie de session dans les en-têtes de la requête.
export async function getSession(headers: IncomingHttpHeaders) {
  return auth.api.getSession({ headers: fromNodeHeaders(headers) });
}
