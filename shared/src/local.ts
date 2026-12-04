import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { z } from "zod";
import { Accounts, Topics } from "./types.ts";

export const ACCOUNTS_FILE = new URL("../../accounts.local.json", import.meta.url);
export const TOPICS_FILE = new URL("../../topics.local.json", import.meta.url);

function read<T>(file: URL, schema: z.ZodType<T>): T {
  if (!existsSync(file)) throw new Error(`${file.pathname} not found — run the setup scripts first`);
  return schema.parse(JSON.parse(readFileSync(file, "utf8")));
}

export const readAccounts = () => read(ACCOUNTS_FILE, Accounts);
export const readTopics = () => read(TOPICS_FILE, Topics);

export function writeLocal(file: URL, data: unknown): void {
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
