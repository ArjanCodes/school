import { generateRandomString, type RandomReader } from "@oslojs/crypto/random";
import { sha256 } from "@oslojs/crypto/sha2";
import {
  encodeBase32LowerCaseNoPadding,
  encodeHexLowerCase,
} from "@oslojs/encoding";

const random: RandomReader = {
  read(bytes: Uint8Array): void {
    crypto.getRandomValues(bytes);
  },
};

// Unambiguous characters, so a code read from an email is easy to type.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function randomToken(): string {
  return encodeBase32LowerCaseNoPadding(
    crypto.getRandomValues(new Uint8Array(20)),
  );
}

// 8 characters from this alphabet span about 10^12 codes, which resists
// brute force where a 6-digit code (10^6) does not.
export function readableCode(length = 8): string {
  return generateRandomString(random, CODE_ALPHABET, length);
}

export function hashSecret(value: string): string {
  return encodeHexLowerCase(sha256(new TextEncoder().encode(value)));
}
