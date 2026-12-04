import { config } from "dotenv";

config({ path: new URL("../../.env", import.meta.url), quiet: true });

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var ${name}`);
  return value;
}
