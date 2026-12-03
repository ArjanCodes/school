import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, beforeEach } from "vitest";
import db from "@/lib/db";

export { db };

type CollectionList = { cursor: { firstBatch: { name: string }[] } };

async function resetDatabase() {
  const { cursor } = (await db.$runCommandRaw({
    listCollections: 1,
    nameOnly: true,
  })) as unknown as CollectionList;

  await Promise.all(
    cursor.firstBatch.map(({ name }) =>
      db.$runCommandRaw({ delete: name, deletes: [{ q: {}, limit: 0 }] }),
    ),
  );
}

// `prisma db push` creates these in real databases; tests create them here so
// unique constraints behave the same.
async function createUniqueIndexes() {
  for (const model of Prisma.dmmf.datamodel.models) {
    const column = (name: string) =>
      model.fields.find((field) => field.name === name)?.dbName ?? name;
    const unique = [
      ...model.fields.filter((f) => f.isUnique).map((f) => [f.name]),
      ...model.uniqueFields,
    ];

    if (unique.length === 0) continue;

    await db.$runCommandRaw({
      createIndexes: model.dbName ?? model.name,
      indexes: unique.map((fields) => ({
        key: Object.fromEntries(fields.map((f) => [column(f), 1])),
        name: fields.join("_"),
        unique: true,
      })),
    });
  }
}

beforeAll(createUniqueIndexes);

beforeEach(resetDatabase);

afterAll(async () => {
  try {
    await db.$runCommandRaw({ dropDatabase: 1 });
  } finally {
    await db.$disconnect();
  }
});
