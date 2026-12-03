// Logged-in user, as seen by the rest of the application.
// Only auth.service.ts knows the shape of Better Auth sessions.
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthSession = {
  user: CurrentUser;
  session: {
    id: string;
    expiresAt: Date;
  };
};
