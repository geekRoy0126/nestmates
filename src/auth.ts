import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { getDb } from "@/server/db";
import { verifyCredentials } from "@/server/services/sign-in";

/**
 * Auth.js turns a thrown CredentialsSignin into an AuthError whose `code` reaches the server action. The code carries
 * only the wait in minutes, never whether the account exists (SEC1.3).
 */
class RateLimited extends CredentialsSignin {
  constructor(minutes: number) {
    super();
    this.code = `rate_limited:${minutes}`;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/signin" },
  providers: [
    Credentials({
      credentials: { email: { label: "Email" }, password: { label: "Password", type: "password" } },
      async authorize(raw) {
        const result = await verifyCredentials(getDb(), raw?.email, raw?.password, Date.now());
        if (result.ok) return result.user;
        if (result.reason === "rate_limited") throw new RateLimited(Math.ceil(result.retryAfterMs / 60_000));
        throw new CredentialsSignin();
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
