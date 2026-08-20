import { openDB, type IDBPDatabase } from "idb";
import type { Story, StorySummary } from "./types";

const DB_NAME = "doodletales";
const STORE = "stories";

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(database) {
        database.createObjectStore(STORE, { keyPath: "id" });
      },
    });
  }
  return dbPromise;
}

/** Save the full Story — Blobs are structured-clone-safe in IndexedDB. */
export async function saveStory(story: Story): Promise<void> {
  await (await db()).put(STORE, story);
}

export async function listStories(): Promise<StorySummary[]> {
  const all: Story[] = await (await db()).getAll(STORE);
  return all
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((s) => ({
      id: s.id,
      title: s.title,
      createdAt: s.createdAt,
      coverBlob: s.cover?.imageBlob ?? null,
    }));
}

export async function getStory(id: string): Promise<Story | undefined> {
  return (await db()).get(STORE, id);
}

export async function deleteStory(id: string): Promise<void> {
  await (await db()).delete(STORE, id);
}
