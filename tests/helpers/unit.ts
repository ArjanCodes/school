import { afterAll, beforeAll, beforeEach } from "vitest";
import db, { ensureIndexes, mongoClient } from "@/lib/db";

export { db };

// The same indexes the app creates at startup, so unique constraints behave
// the same.
beforeAll(ensureIndexes);

beforeEach(async () => {
  await Promise.all(
    Object.values(db).map((collection) => collection.deleteMany({})),
  );
});

afterAll(async () => {
  try {
    await mongoClient().db().dropDatabase();
  } finally {
    await mongoClient().close();
  }
});
