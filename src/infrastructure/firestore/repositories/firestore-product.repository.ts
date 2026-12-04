import {
  isTargetLocaleCode,
  type CreateProductInput,
  type Product,
  type ProductLocalizedFields,
  type ProductPricePatch,
  type TargetLocaleCode,
  type UpdateProductInput,
} from "@/core/domain";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type { IProductRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapProduct, stripUndefined } from "../mappers";

const FIRESTORE_BATCH_CHUNK_SIZE = 400;

function compareSortOrder(a: Product, b: Product): number {
  return a.sortOrder < b.sortOrder ? -1 : a.sortOrder > b.sortOrder ? 1 : 0;
}

export class FirestoreProductRepository implements IProductRepository {
  async findById(id: string): Promise<Product | null> {
    const db = getFirestoreDb();
    const doc = await db.collection(COLLECTIONS.PRODUCTS).doc(id).get();
    if (!doc.exists) {
      return null;
    }
    const data = doc.data();
    return data ? mapProduct(doc.id, data) : null;
  }

  async findAllByRestaurant(restaurantId: string): Promise<Product[]> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.PRODUCTS)
      .where("restaurantId", "==", restaurantId)
      .get();

    return snapshot.docs
      .map((doc) => mapProduct(doc.id, doc.data()))
      .sort(compareSortOrder);
  }

  async findAllByMenu(menuId: string): Promise<Product[]> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.PRODUCTS)
      .where("menuId", "==", menuId)
      .get();

    return snapshot.docs
      .map((doc) => mapProduct(doc.id, doc.data()))
      .sort(compareSortOrder);
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.PRODUCTS)
      .where("categoryId", "==", categoryId)
      .orderBy("sortOrder", "asc")
      .get();

    return snapshot.docs.map((doc) => mapProduct(doc.id, doc.data()));
  }

  async findByMenu(menuId: string): Promise<Product[]> {
    return this.findAllByMenu(menuId);
  }

  async findActiveByMenu(menuId: string): Promise<Product[]> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.PRODUCTS)
      .where("menuId", "==", menuId)
      .where("isActive", "==", true)
      .orderBy("sortOrder", "asc")
      .get();

    return snapshot.docs.map((doc) => mapProduct(doc.id, doc.data()));
  }

  async create(input: CreateProductInput): Promise<Product> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.PRODUCTS).doc();
    const now = new Date();

    const payload = stripUndefined({
      restaurantId: input.restaurantId,
      menuId: input.menuId,
      categoryId: input.categoryId,
      ownerId: input.ownerId,
      name: input.name,
      description: input.description ?? "",
      price: input.price,
      image: input.image ?? null,
      variations: input.variations ?? [],
      optionGroups: input.optionGroups ?? [],
      allergenKeys: input.allergenKeys ?? [],
      dietaryKeys: input.dietaryKeys ?? [],
      tagKeys: input.tagKeys ?? [],
      isActive: input.isActive ?? true,
      isSoldOut: input.isSoldOut ?? false,
      sortOrder: input.sortOrder,
      translations: input.translations,
      createdAt: now,
      updatedAt: now,
    });

    await ref.set(payload);
    return mapProduct(ref.id, payload);
  }

  async bulkCreate(items: CreateProductInput[]): Promise<Product[]> {
    if (items.length === 0) {
      return [];
    }

    const db = getFirestoreDb();
    const collection = db.collection(COLLECTIONS.PRODUCTS);
    const now = new Date();
    const created: Product[] = [];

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
          categoryId: item.categoryId,
          ownerId: item.ownerId,
          name: item.name,
          description: item.description ?? "",
          price: item.price,
          image: item.image ?? null,
          variations: item.variations ?? [],
          optionGroups: item.optionGroups ?? [],
          allergenKeys: item.allergenKeys ?? [],
          dietaryKeys: item.dietaryKeys ?? [],
          tagKeys: item.tagKeys ?? [],
          isActive: item.isActive ?? true,
          isSoldOut: item.isSoldOut ?? false,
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
        created.push(mapProduct(entry.id, entry.payload));
      }
    }

    return created;
  }

  async update(
    id: string,
    ownerId: string,
    input: UpdateProductInput,
  ): Promise<Product> {
    const db = getFirestoreDb();
    const ref = db.collection(COLLECTIONS.PRODUCTS).doc(id);

    return db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Ürün bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Ürün bulunamadı.");
      }

      const existing = mapProduct(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu ürünü güncelleme yetkiniz yok.");
      }

      const updates = stripUndefined({
        ...input,
        updatedAt: new Date(),
      });

      tx.update(ref, updates);

      return mapProduct(id, {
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
    const ref = db.collection(COLLECTIONS.PRODUCTS).doc(id);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Ürün bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Ürün bulunamadı.");
      }

      const existing = mapProduct(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu ürünü sıralama yetkiniz yok.");
      }

      tx.update(ref, {
        sortOrder,
        updatedAt: new Date(),
      });
    });
  }

  async bulkUpdatePrices(
    ownerId: string,
    patches: ProductPricePatch[],
  ): Promise<number> {
    if (patches.length === 0) {
      return 0;
    }

    const deduplicatedMap = new Map<string, ProductPricePatch>();
    for (const patch of patches) {
      deduplicatedMap.set(patch.productId, patch);
    }
    const uniquePatches = Array.from(deduplicatedMap.values());

    const db = getFirestoreDb();
    const collection = db.collection(COLLECTIONS.PRODUCTS);

    const chunks: ProductPricePatch[][] = [];
    for (
      let index = 0;
      index < uniquePatches.length;
      index += FIRESTORE_BATCH_CHUNK_SIZE
    ) {
      chunks.push(
        uniquePatches.slice(index, index + FIRESTORE_BATCH_CHUNK_SIZE),
      );
    }

    // Yazma öncesi tüm parçalardaki dokümanların varlığını ve ownerId eşleşmesini doğrula.
    // Tek kayıt bile yetkisiz veya eksikse hiçbir batch commit edilmeden işlem iptal edilir.
    for (const chunk of chunks) {
      const refs = chunk.map((patch) => collection.doc(patch.productId));
      const snapshots = await db.getAll(...refs);

      for (const snapshot of snapshots) {
        if (!snapshot.exists) {
          throw new NotFoundError("Güncellenecek ürünlerden biri bulunamadı.");
        }
        const data = snapshot.data();
        if (!data || data.ownerId !== ownerId) {
          throw new ForbiddenError(
            "Bu ürünlerin fiyatını güncelleme yetkiniz bulunmuyor.",
          );
        }
      }
    }

    const now = new Date();
    for (const chunk of chunks) {
      const batch = db.batch();
      for (const patch of chunk) {
        const ref = collection.doc(patch.productId);
        batch.update(
          ref,
          stripUndefined({
            price: patch.price,
            variations: patch.variations,
            optionGroups: patch.optionGroups,
            updatedAt: now,
          }),
        );
      }
      await batch.commit();
    }

    return uniquePatches.length;
  }

  async bulkUpdateLocaleTranslations(
    ownerId: string,
    locale: TargetLocaleCode,
    entries: Array<{ id: string; fields: ProductLocalizedFields }>,
  ): Promise<number> {
    if (!isTargetLocaleCode(locale)) {
      throw new ValidationError("Geçersiz hedef dil kodu.");
    }
    if (entries.length === 0) {
      return 0;
    }

    const deduplicatedMap = new Map<
      string,
      { id: string; fields: ProductLocalizedFields }
    >();
    for (const entry of entries) {
      deduplicatedMap.set(entry.id, entry);
    }
    const uniqueEntries = Array.from(deduplicatedMap.values());

    const db = getFirestoreDb();
    const collection = db.collection(COLLECTIONS.PRODUCTS);

    const chunks: Array<Array<{ id: string; fields: ProductLocalizedFields }>> =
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

    // Yazma öncesi tüm parçalardaki dokümanların varlığını ve ownerId eşleşmesini doğrula.
    for (const chunk of chunks) {
      const refs = chunk.map((entry) => collection.doc(entry.id));
      const snapshots = await db.getAll(...refs);

      for (const snapshot of snapshots) {
        if (!snapshot.exists) {
          throw new NotFoundError("Güncellenecek ürünlerden biri bulunamadı.");
        }
        const data = snapshot.data();
        if (!data || data.ownerId !== ownerId) {
          throw new ForbiddenError(
            "Bu ürünlerin çevirisini güncelleme yetkiniz bulunmuyor.",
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
          variationLabels: entry.fields.variationLabels,
          optionGroupNames: entry.fields.optionGroupNames,
          optionItemNames: entry.fields.optionItemNames,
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
    const ref = db.collection(COLLECTIONS.PRODUCTS).doc(id);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundError("Ürün bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Ürün bulunamadı.");
      }

      const existing = mapProduct(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu ürünü silme yetkiniz yok.");
      }

      tx.delete(ref);
    });
  }
}
