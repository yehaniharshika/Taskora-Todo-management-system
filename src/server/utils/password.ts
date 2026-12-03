// Password hashing and verification using bcrypt
import bcrypt from "bcryptjs";

// The hash runs 2^12 (4096) rounds. Deliberately slow to make brute-force attacks expensive.
const BCRYPT_COST_FACTOR = 12;

export const hashPassword = (plain: string) =>
  bcrypt.hash(plain, BCRYPT_COST_FACTOR);

export const comparePassword = (plain: string, hash: string) =>
  bcrypt.compare(plain, hash);