import {
  isTargetLocaleCode,
  type Category,
  type CreateCategoryInput,
  type LocalizedTextFields,
  type TargetLocaleCode,
  type UpdateCategoryInput,
} from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type { ICategoryRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapCategory, stripUndefined } from "../mappers";

const FIRESTORE_BATCH_CHUNK_SIZE = 400;

function compareSortOrder(a: Category, b: Category): number {
  return a.sortOrder < b.sortOrder ? -1 : a.sortOrder > b.sortOrder ? 1 : 0;
}

export class FirestoreCategoryRepository implements ICategoryRepository {
  async findById(id: string): Promise<Category | null> {
    const db = getFirestoreDb();
    const doc = await db.collection(COLLECTIONS.CATEGORIES).doc(id).get();
    if (!doc.exists) {
      return null;
    }
    const data = doc.data();
    return data ? mapCategory(doc.id, data) : null;
  }

  async findAllByRestaurant(restaurantId: string): Promise<Category[]> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.CATEGORIES)
      .where("restaurantId", "==", restaurantId)
      .get();

    return snapshot.docs
      .map((doc) => mapCategory(doc.id, doc.data()))
      .sort(compareSortOrder);
  }

  async findByMenu(
    menuId: string,
    options?: { activeOnly?: boolean },
  ): Promise<Category[]> {
    const db = getFirestoreDb();
    let query = db
      .collection(COLLECTIONS.CATEGORIES)
      .where("menuId", "==", menuId);

    if (options?.activeOnly) {
      query = query.where("isActive", "==", true);
    }

    const snapshot = await query.orderBy("sortOrder", "asc").get();
    return snapshot.docs.map((doc) => mapCategory(doc.id, doc.data()));
  }

  async create(input: CreateCategoryInput): Promise<Category> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.CATEGORIES).doc();
    const now = new Date();

    const payload = stripUndefined({
      restaurantId: input.restaurantId,
      menuId: input.menuId,
      ownerId: input.ownerId,
      name: input.name,
      description: input.description ?? "",
      image: input.image ?? null,
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder,
      translations: input.translations,
      createdAt: now,
      updatedAt: now,
    });

    await ref.set(payload);
    return mapCategory(ref.id, payload);
  }

  async bulkCreate(items: CreateCategoryInput[]): Promise<Category[]> {
    if (items.length === 0) {
      return [];
    }

    const db = getFirestoreDb();
    const collection = db.collection(COLLECTIONS.CATEGORIES);
    const now = new Date();
    const created: Category[] = [];

    for (
      let index = 0;
      index < items.length;
      index += FIRESTORE_BATCH_CHUNK_SIZE
    ) {
      const chunk = items.slice(index, index + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = db.batch();
      const pending: Array<{ id: string; payload: Record<string, unknown> }> =
        [];

      for (const item of chunk) {
        const ref = collection.doc();
        const payload = stripUndefined({
          restaurantId: item.restaurantId,
          menuId: item.menuId,
          ownerId: item.ownerId,
          name: item.name,
          description: item.description ?? "",
          image: item.image ?? null,
          isActive: item.isActive ?? true,
          sortOrder: item.sortOrder,
          translations: item.translations,
          createdAt: now,
          updatedAt: now,
        });
        batch.set(ref, payload);
        pending.push({ id: ref.id, payload });
      }

      await batch.commit();
      for (const entry of pending) {
        created.push(mapCategory(entry.id, entry.payload));
      }
    }

    return created;
  }

  async update(
    id: string,
    ownerId: string,
    input: UpdateCategoryInput,
  ): Promise<Category> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.CATEGORIES).doc(id);

    return db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Kategori bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Kategori bulunamadı.");
      }

      const existing = mapCategory(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu kategoriyi güncelleme yetkiniz yok.");
      }

      const updates = stripUndefined({
        ...input,
        updatedAt: new Date(),
      });

      tx.update(ref, updates);

      return mapCategory(id, {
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
    const ref = db.collection(COLLECTIONS.CATEGORIES).doc(id);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Kategori bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Kategori bulunamadı.");
      }

      const existing = mapCategory(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu kategoriyi sıralama yetkiniz yok.");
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
    const collection = db.collection(COLLECTIONS.CATEGORIES);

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

    // Yazma öncesi güncellenecek tüm kategori dokümanlarında varlık ve ownerId doğrulanır.
    for (const chunk of chunks) {
      const refs = chunk.map((entry) => collection.doc(entry.id));
      const snapshots = await db.getAll(...refs);

      for (const snapshot of snapshots) {
        if (!snapshot.exists) {
          throw new NotFoundError(
            "Güncellenecek kategorilerden biri bulunamadı.",
          );
        }
        const data = snapshot.data();
        if (!data || data.ownerId !== ownerId) {
          throw new ForbiddenError(
            "Bu kategorilerin çevirisini güncelleme yetkiniz bulunmuyor.",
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
    const ref = db.collection(COLLECTIONS.CATEGORIES).doc(id);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Kategori bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Kategori bulunamadı.");
      }

      const existing = mapCategory(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu kategoriyi silme yetkiniz yok.");
      }

      tx.delete(ref);
    });
  }
}
