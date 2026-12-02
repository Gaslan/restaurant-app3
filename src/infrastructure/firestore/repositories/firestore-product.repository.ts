import type {
  CreateProductInput,
  Product,
  UpdateProductInput,
} from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import type { IProductRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapProduct, stripUndefined } from "../mappers";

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
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.PRODUCTS)
      .where("menuId", "==", menuId)
      .get();

    return snapshot.docs
      .map((doc) => mapProduct(doc.id, doc.data()))
      .sort((a, b) =>
        a.sortOrder < b.sortOrder ? -1 : a.sortOrder > b.sortOrder ? 1 : 0,
      );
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
