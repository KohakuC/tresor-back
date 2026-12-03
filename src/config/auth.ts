import { betterAuth } from "better-auth/minimal";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDatabase } from "./database.ts";
import { env } from "./env.ts";

export const auth = betterAuth({
  database: mongodbAdapter(getDatabase()),
  baseURL: env.BETTER_AUTH_URL,
  // The basePath is the path where the auth routes will be mounted.
  basePath: "/api/auth",
  secret: env.BETTER_AUTH_SECRET,
  // Autorize requests from the frontend URL to access the auth routes.
  trustedOrigins: [env.FRONTEND_URL],
  user: {
    modelName: "users",
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
});
