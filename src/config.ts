import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  appId: process.env.META_APP_ID ?? "",
  appSecret: process.env.META_APP_SECRET ?? "",
  redirectUri: process.env.META_REDIRECT_URI ?? "https://localhost/callback",
  get threadsUserId(): string {
    return required("THREADS_USER_ID");
  },
  get accessToken(): string {
    return required("THREADS_ACCESS_TOKEN");
  },
};
