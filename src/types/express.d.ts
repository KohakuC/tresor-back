import type { AuthSession } from "./auth.ts";

// Types res.locals.auth, filled by authMiddleware.
declare global {
  namespace Express {
    interface Locals {
      auth?: AuthSession;
    }
  }
}

export {};
