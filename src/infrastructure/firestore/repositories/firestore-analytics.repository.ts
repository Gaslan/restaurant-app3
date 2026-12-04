import { FieldValue } from "firebase-admin/firestore";
import type { QrDailyStat, RecordQrAnalyticsBatchInput } from "@/core/domain";
import type { IAnalyticsRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapQrDailyStat } from "../mappers";

const FIRESTORE_BATCH_CHUNK_SIZE = 400;
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HOUR_KEY_REGEX = /^(?:[01]\d|2[0-3])$/;
const SAFE_PRODUCT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function buildDailyStatDocId(restaurantId: string, date: string): string {
  return `${restaurantId}_${date}`;
}

export class FirestoreAnalyticsRepository implements IAnalyticsRepository {
  async incrementDailyStats(input: RecordQrAnalyticsBatchInput): Promise<void> {
    if (!DATE_KEY_REGEX.test(input.date)) {
      return;
    }

    const welcomeDelta =
      Number.isFinite(input.welcomeViewsDelta) && input.welcomeViewsDelta > 0
        ? Math.floor(input.welcomeViewsDelta)
        : 0;
    const menuDelta =
      Number.isFinite(input.menuViewsDelta) && input.menuViewsDelta > 0
        ? Math.floor(input.menuViewsDelta)
        : 0;

    const productCountsPatch: Record<string, FieldValue> = {};
    let totalProductOpensDelta = 0;

    for (const [productId, rawDelta] of Object.entries(
      input.productOpenDeltas,
    )) {
      if (
        FORBIDDEN_KEYS.has(productId) ||
        !SAFE_PRODUCT_ID_REGEX.test(productId)
      ) {
        continue;
      }
      const delta =
        typeof rawDelta === "number" && Number.isFinite(rawDelta) && rawDelta > 0
          ? Math.floor(rawDelta)
          : 0;
      if (delta <= 0) {
        continue;
      }
      productCountsPatch[productId] = FieldValue.increment(delta);
      totalProductOpensDelta += delta;
    }

    const viewsDelta = welcomeDelta + menuDelta;
    if (viewsDelta === 0 && totalProductOpensDelta === 0) {
      return;
    }

    const db = getFirestoreDb();
    const docRef = db
      .collection(COLLECTIONS.QR_DAILY_STATS)
      .doc(buildDailyStatDocId(input.restaurantId, input.date));

    const payload: Record<string, unknown> = {
      restaurantId: input.restaurantId,
      date: input.date,
      welcomeViews: FieldValue.increment(welcomeDelta),
      menuViews: FieldValue.increment(menuDelta),
      productOpens: FieldValue.increment(totalProductOpensDelta),
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (viewsDelta > 0 && HOUR_KEY_REGEX.test(input.hour)) {
      payload.hourlyViews = {
        [input.hour]: FieldValue.increment(viewsDelta),
      };
    }

    if (totalProductOpensDelta > 0) {
      payload.productCounts = productCountsPatch;
    }

    await docRef.set(payload, { merge: true });
  }

  async findByRestaurantAndDates(
    restaurantId: string,
    dates: string[],
  ): Promise<QrDailyStat[]> {
    const uniqueDates = Array.from(
      new Set(dates.filter((date) => DATE_KEY_REGEX.test(date))),
    );

    if (uniqueDates.length === 0) {
      return [];
    }

    const db = getFirestoreDb();
    const collection = db.collection(COLLECTIONS.QR_DAILY_STATS);
    const results: QrDailyStat[] = [];

    for (
      let index = 0;
      index < uniqueDates.length;
      index += FIRESTORE_BATCH_CHUNK_SIZE
    ) {
      const dateChunk = uniqueDates.slice(
        index,
        index + FIRESTORE_BATCH_CHUNK_SIZE,
      );
      const refs = dateChunk.map((date) =>
        collection.doc(buildDailyStatDocId(restaurantId, date)),
      );
      const snapshots = await db.getAll(...refs);

      for (const snapshot of snapshots) {
        if (!snapshot.exists) {
          continue;
        }
        const data = snapshot.data();
        if (!data) {
          continue;
        }
        const mapped = mapQrDailyStat(snapshot.id, data);
        if (mapped.restaurantId === restaurantId) {
          results.push(mapped);
        }
      }
    }

    return results;
  }

  async deleteByRestaurant(restaurantId: string): Promise<void> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.QR_DAILY_STATS)
      .where("restaurantId", "==", restaurantId)
      .get();

    if (snapshot.empty) {
      return;
    }

    for (
      let index = 0;
      index < snapshot.docs.length;
      index += FIRESTORE_BATCH_CHUNK_SIZE
    ) {
      const chunk = snapshot.docs.slice(
        index,
        index + FIRESTORE_BATCH_CHUNK_SIZE,
      );
      const batch = db.batch();
      for (const doc of chunk) {
        batch.delete(doc.ref);
      }
      await batch.commit();
    }
  }
}
