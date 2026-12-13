import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify<string, Buffer, number, Buffer>(scrypt);
const KEY_LENGTH = 64;

/** Zwraca `sól:skrót` w zapisie szesnastkowym. Każde hasło dostaje własną sól. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [salt, key] = hash.split(":").map((part) => Buffer.from(part, "hex"));
  const actual = await scryptAsync(password, salt, KEY_LENGTH);
  return timingSafeEqual(actual, key);
}
