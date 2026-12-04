import {
  isTargetLocaleCode,
  type CreateMenuInput,
  type LocalizedTextFields,
  type Menu,
  type TargetLocaleCode,
  type UpdateMenuInput,
} from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type { IMenuRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapMenu, stripUndefined } from "../mappers";

const FIRESTORE_BATCH_CHUNK_SIZE = 400;

export class FirestoreMenuRepository implements IMenuRepository {
  async findById(id: string): Promise<Menu | null> {
    const db = getFirestoreDb();
    const doc = await db.collection(COLLECTIONS.MENUS).doc(id).get();
    if (!doc.exists) {
      return null;
    }
    const data = doc.data();
    return data ? mapMenu(doc.id, data) : null;
  }

  async findByRestaurant(
    restaurantId: string,
    options?: { activeOnly?: boolean },
  ): Promise<Menu[]> {
    const db = getFirestoreDb();
    let query = db
      .collection(COLLECTIONS.MENUS)
      .where("restaurantId", "==", restaurantId);

    if (options?.activeOnly) {
      query = query.where("isActive", "==", true);
    }

    const snapshot = await query.orderBy("sortOrder", "asc").get();
    return snapshot.docs.map((doc) => mapMenu(doc.id, doc.data()));
  }

  async create(input: CreateMenuInput): Promise<Menu> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.MENUS).doc();
    const now = new Date();

    const payload = stripUndefined({
      restaurantId: input.restaurantId,
      ownerId: input.ownerId,
      name: input.name,
      description: input.description ?? "",
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder,
      translations: input.translations,
      createdAt: now,
      updatedAt: now,
    });

    await ref.set(payload);
    return mapMenu(ref.id, payload);
  }

  async update(
    id: string,
    ownerId: string,
    input: UpdateMenuInput,
  ): Promise<Menu> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.MENUS).doc(id);

    return db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Menü bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Menü bulunamadı.");
      }

      const existing = mapMenu(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu menüyü güncelleme yetkiniz yok.");
      }

      const updates = stripUndefined({
        ...input,
        updatedAt: new Date(),
      });

      tx.update(ref, updates);

      return mapMenu(id, {
        ...existingData,
        ...updates,
      });
    });
  }

  async updateSortOrder(
    id: string,
    ownerId: string,
    sortOrder: string,
  ): Promise<void> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.MENUS).doc(id);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Menü bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Menü bulunamadı.");
      }

      const existing = mapMenu(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu menüyü sıralama yetkiniz yok.");
      }

      tx.update(ref, {
        sortOrder,
        updatedAt: new Date(),
      });
    });
  }

  async bulkUpdateLocaleTranslations(
    ownerId: string,
    locale: TargetLocaleCode,
    entries: Array<{ id: string; fields: LocalizedTextFields }>,
  ): Promise<number> {
    if (!isTargetLocaleCode(locale)) {
      throw new ValidationError("Geçersiz hedef dil kodu.");
    }
    if (entries.length === 0) {
      return 0;
    }

    const deduplicatedMap = new Map<
      string,
      { id: string; fields: LocalizedTextFields }
    >();
    for (const entry of entries) {
      deduplicatedMap.set(entry.id, entry);
    }
    const uniqueEntries = Array.from(deduplicatedMap.values());

    const db = getFirestoreDb();
    const collection = db.collection(COLLECTIONS.MENUS);

    const chunks: Array<Array<{ id: string; fields: LocalizedTextFields }>> =
      [];
    for (
      let index = 0;
      index < uniqueEntries.length;
      index += FIRESTORE_BATCH_CHUNK_SIZE
    ) {
      chunks.push(
        uniqueEntries.slice(index, index + FIRESTORE_BATCH_CHUNK_SIZE),
      );
    }

    // Yazma öncesi güncellenecek tüm menü dokümanlarında varlık ve ownerId doğrulanır.
    for (const chunk of chunks) {
      const refs = chunk.map((entry) => collection.doc(entry.id));
      const snapshots = await db.getAll(...refs);

      for (const snapshot of snapshots) {
        if (!snapshot.exists) {
          throw new NotFoundError("Güncellenecek menülerden biri bulunamadı.");
        }
        const data = snapshot.data();
        if (!data || data.ownerId !== ownerId) {
          throw new ForbiddenError(
            "Bu menülerin çevirisini güncelleme yetkiniz bulunmuyor.",
          );
        }
      }
    }

    const now = new Date();
    const fieldPath = `translations.${locale}`;
    for (const chunk of chunks) {
      const batch = db.batch();
      for (const entry of chunk) {
        const ref = collection.doc(entry.id);
        const cleanedFields = stripUndefined({
          name: entry.fields.name?.trim() || undefined,
          description: entry.fields.description?.trim() || undefined,
        });
        batch.update(ref, {
          [fieldPath]: cleanedFields,
          updatedAt: now,
        });
      }
      await batch.commit();
    }

    return uniqueEntries.length;
  }

  async delete(id: string, ownerId: string): Promise<void> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.MENUS).doc(id);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Menü bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Menü bulunamadı.");
      }

      const existing = mapMenu(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu menüyü silme yetkiniz yok.");
      }

      tx.delete(ref);
    });
  }
}
