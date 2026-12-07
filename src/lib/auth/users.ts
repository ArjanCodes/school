import db, { type User } from "@/lib/db";

/**
 * Returns the member with this email, creating the account when there is
 * none. The name is only used for a new account. Safe to repeat.
 */
export async function findOrCreateUser(
  email: string,
  name?: string,
): Promise<User> {
  const user = await db.users.findOneAndUpdate(
    { email },
    { $setOnInsert: { name, isAdmin: false, createdAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  if (!user) {
    throw new Error("The upsert of a member returned no document");
  }
  return user;
}
