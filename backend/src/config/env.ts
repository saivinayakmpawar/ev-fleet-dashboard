import dotenv from "dotenv";
import path from "path";

// Allow NODE_ENV=test to load .env.test instead of .env
const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: path.resolve(__dirname, "../../", envFile) });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  corsOrigin: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(","),
  offlineAfterSeconds: Number(process.env.OFFLINE_AFTER_SECONDS ?? 30),
  staleAfterSeconds: Number(process.env.STALE_AFTER_SECONDS ?? 10),
  loginRateLimitWindowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS ?? 900000),
  loginRateLimitMax: Number(process.env.LOGIN_RATE_LIMIT_MAX ?? 10),
};

if (env.jwtSecret.length < 32) {
  // eslint-disable-next-line no-console
  console.warn(
    "[config] JWT_SECRET is shorter than 32 characters. Use a longer, random secret in production."
  );
}
