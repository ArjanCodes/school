import {
  type Document,
  type IndexDescription,
  MongoClient,
  type ObjectId,
} from "mongodb";

export type User = {
  _id: ObjectId;
  email: string;
  name?: string;
  /** Set the first time the member starts a checkout. */
  stripeCustomerId?: string;
  isAdmin: boolean;
  createdAt: Date;
  lastActive?: Date;
};

/**
 * `_id` is the SHA-256 hash of the token in the cookie, so a database leak
 * does not hand out working sessions.
 */
export type Session = { _id: string; userId: ObjectId; expiresAt: Date };

/** A one-time login code. Only its hash is stored. One live code per email. */
type LoginCode = {
  _id: ObjectId;
  email: string;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
};

/**
 * What gives a member access. Access checks read only this collection, so
 * it does not matter whether the access was paid by the member or by their
 * employer.
 */
export type Entitlement = {
  _id: ObjectId;
  userId: ObjectId;
  /**
   * `SUBSCRIPTION` is the member's own Stripe subscription, and `sourceRef`
   * its id. `BUSINESS_SEAT` is a seat a company bought in the B2B portal,
   * and `sourceRef` the Stripe product id the portal sells the seat under.
   */
  source: "SUBSCRIPTION" | "BUSINESS_SEAT";
  sourceRef: string;
  stripeProductId: string;
  /** End of the paid period. Null means it has no end date of its own. */
  activeUntil: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

// One client per process, kept on `globalThis` so a hot reload in dev and
// the separate bundles of a build share it. It connects on first use, so
// importing this file needs no database: `next build` runs with a
// placeholder URL.
const globalForMongo = globalThis as unknown as { mongo?: MongoClient };

export function mongoClient(): MongoClient {
  // `ignoreUndefined` leaves an optional field out of the document, instead
  // of storing it as null.
  globalForMongo.mongo ??= new MongoClient(process.env.DATABASE_URL, {
    ignoreUndefined: true,
  });
  return globalForMongo.mongo;
}

// The database is the one named in DATABASE_URL.
const collection = <T extends Document>(name: string) =>
  mongoClient().db().collection<T>(name);

const db = {
  get users() {
    return collection<User>("users");
  },
  get sessions() {
    return collection<Session>("sessions");
  },
  get loginCodes() {
    return collection<LoginCode>("login_codes");
  },
  get entitlements() {
    return collection<Entitlement>("entitlements");
  },
};

export default db;

// The names are the ones the databases already have, from when Prisma made
// these indexes: creating an index that exists under another name fails.
const indexes: Record<keyof typeof db, IndexDescription[]> = {
  users: [
    { key: { email: 1 }, name: "users_email_key", unique: true },
    // Not unique: MongoDB would treat every missing value as a duplicate.
    { key: { stripeCustomerId: 1 }, name: "users_stripeCustomerId_idx" },
  ],
  sessions: [{ key: { userId: 1 }, name: "sessions_userId_idx" }],
  loginCodes: [
    { key: { email: 1 }, name: "login_codes_email_key", unique: true },
  ],
  entitlements: [
    {
      key: { userId: 1, source: 1, sourceRef: 1 },
      name: "entitlements_userId_source_sourceRef_key",
      unique: true,
    },
    { key: { sourceRef: 1 }, name: "entitlements_sourceRef_idx" },
  ],
};

/** Creates the indexes that are missing. Runs when the app starts. */
export async function ensureIndexes(): Promise<void> {
  await Promise.all(
    (Object.keys(indexes) as (keyof typeof db)[]).map((name) =>
      db[name].createIndexes(indexes[name]),
    ),
  );
}
