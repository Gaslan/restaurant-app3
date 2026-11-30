import type { CreateMenuInput, Menu, UpdateMenuInput } from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import type { IMenuRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import { mapMenu, stripUndefined } from "../mappers";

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
