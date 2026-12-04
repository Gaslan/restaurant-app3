import { FieldValue } from "firebase-admin/firestore";
import type { IAiUsageRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";

function buildUsageDocId(userId: string, monthKey: string): string {
  return `${userId}_${monthKey}`;
}

function parseCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

export class FirestoreAiUsageRepository implements IAiUsageRepository {
  async getMonthlyImportCount(
    userId: string,
    monthKey: string,
  ): Promise<number> {
    const db = getFirestoreDb();
    const doc = await db
      .collection(COLLECTIONS.AI_USAGE)
      .doc(buildUsageDocId(userId, monthKey))
      .get();

    if (!doc.exists) {
      return 0;
    }

    const data = doc.data();
    return parseCount(data?.importCount);
  }

  async incrementMonthlyImportCount(
    userId: string,
    monthKey: string,
  ): Promise<number> {
    const db = getFirestoreDb();
    const ref = db
      .collection(COLLECTIONS.AI_USAGE)
      .doc(buildUsageDocId(userId, monthKey));

    await ref.set(
      {
        userId,
        monthKey,
        importCount: FieldValue.increment(1),
        updatedAt: new Date(),
      },
      { merge: true },
    );

    const updated = await ref.get();
    return parseCount(updated.data()?.importCount);
  }

  async getMonthlyTranslationCount(
    userId: string,
    monthKey: string,
  ): Promise<number> {
    const db = getFirestoreDb();
    const doc = await db
      .collection(COLLECTIONS.AI_USAGE)
      .doc(buildUsageDocId(userId, monthKey))
      .get();

    if (!doc.exists) {
      return 0;
    }

    const data = doc.data();
    return parseCount(data?.translationCount);
  }

  async incrementMonthlyTranslationCount(
    userId: string,
    monthKey: string,
  ): Promise<number> {
    const db = getFirestoreDb();
    const ref = db
      .collection(COLLECTIONS.AI_USAGE)
      .doc(buildUsageDocId(userId, monthKey));

    await ref.set(
      {
        userId,
        monthKey,
        translationCount: FieldValue.increment(1),
        updatedAt: new Date(),
      },
      { merge: true },
    );

    const updated = await ref.get();
    return parseCount(updated.data()?.translationCount);
  }
}
