import {
  PLAN_LIMITS,
  type Subscription,
  type UpsertSubscriptionInput,
} from "@/core/domain";
import type { ISubscriptionRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapSubscription, stripUndefined, toDate } from "../mappers";

export class FirestoreSubscriptionRepository
  implements ISubscriptionRepository
{
  async findByUserId(userId: string): Promise<Subscription | null> {
    const db = getFirestoreDb();
    const doc = await db
      .collection(COLLECTIONS.SUBSCRIPTIONS)
      .doc(userId)
      .get();

    if (!doc.exists) {
      return null;
    }

    const data = doc.data();
    return data ? mapSubscription(doc.id, data) : null;
  }

  async upsert(input: UpsertSubscriptionInput): Promise<Subscription> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.SUBSCRIPTIONS).doc(input.userId);

    return db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      const now = new Date();
      const existingData = doc.exists ? doc.data() : undefined;
      const createdAt = existingData?.createdAt
        ? toDate(existingData.createdAt)
        : now;

      const payload = stripUndefined({
        userId: input.userId,
        plan: input.plan,
        status: input.status,
        maxRestaurants: input.maxRestaurants ?? PLAN_LIMITS[input.plan],
        currentPeriodEnd:
          input.currentPeriodEnd !== undefined ? input.currentPeriodEnd : null,
        paymentProvider: input.paymentProvider,
        providerCustomerId: input.providerCustomerId,
        providerSubscriptionId: input.providerSubscriptionId,
        createdAt,
        updatedAt: now,
      });

      tx.set(ref, payload, { merge: true });

      return mapSubscription(ref.id, {
        ...existingData,
        ...payload,
      });
    });
  }
}
