import {
  DEFAULT_RESTAURANT_BRANDING,
  DEFAULT_RESTAURANT_CONTACTS,
  DEFAULT_RESTAURANT_LOCATION,
  DEFAULT_WEEKLY_WORKING_HOURS,
  isTargetLocaleCode,
  type CreateRestaurantInput,
  type LocaleCode,
  type Restaurant,
  type TargetLocaleCode,
  type UpdateRestaurantInput,
} from "@/core/domain";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/domain-errors";
import type { IRestaurantRepository } from "@/core/repositories";
import { COLLECTIONS, getFirestoreDb } from "../client";
import {
  mapRestaurant,
  normalizeEnabledLocales,
  stripUndefined,
} from "../mappers";

export class FirestoreRestaurantRepository implements IRestaurantRepository {
  async findById(id: string): Promise<Restaurant | null> {
    const db = getFirestoreDb();
    const doc = await db.collection(COLLECTIONS.RESTAURANTS).doc(id).get();
    if (!doc.exists) {
      return null;
    }
    const data = doc.data();
    return data ? mapRestaurant(doc.id, data) : null;
  }

  async findBySlug(slug: string): Promise<Restaurant | null> {
    const db = getFirestoreDb();
    const slugDoc = await db
      .collection(COLLECTIONS.RESTAURANT_SLUGS)
      .doc(slug)
      .get();
    if (!slugDoc.exists) {
      return null;
    }

    const restaurantId = slugDoc.data()?.restaurantId;
    if (typeof restaurantId !== "string" || !restaurantId) {
      return null;
    }

    return this.findById(restaurantId);
  }

  async findAllByOwner(ownerId: string): Promise<Restaurant[]> {
    const db = getFirestoreDb();
    const snapshot = await db
      .collection(COLLECTIONS.RESTAURANTS)
      .where("ownerId", "==", ownerId)
      .orderBy("createdAt", "asc")
      .get();

    return snapshot.docs.map((doc) => mapRestaurant(doc.id, doc.data()));
  }

  async countByOwner(ownerId: string): Promise<number> {
    const db = getFirestoreDb();
    const aggregateSnapshot = await db
      .collection(COLLECTIONS.RESTAURANTS)
      .where("ownerId", "==", ownerId)
      .count()
      .get();

    return aggregateSnapshot.data().count;
  }

  async isSlugAvailable(
    slug: string,
    excludeRestaurantId?: string,
  ): Promise<boolean> {
    const db = getFirestoreDb();
    const slugDoc = await db
      .collection(COLLECTIONS.RESTAURANT_SLUGS)
      .doc(slug)
      .get();

    if (!slugDoc.exists) {
      return true;
    }

    if (excludeRestaurantId) {
      return slugDoc.data()?.restaurantId === excludeRestaurantId;
    }

    return false;
  }

  async create(input: CreateRestaurantInput): Promise<Restaurant> {
    const db = getFirestoreDb();
    const restaurantsCol = db.collection(COLLECTIONS.RESTAURANTS);
    const slugsCol = db.collection(COLLECTIONS.RESTAURANT_SLUGS);

    return db.runTransaction(async (tx) => {
      const slugRef = slugsCol.doc(input.slug);
      const slugDoc = await tx.get(slugRef);

      if (slugDoc.exists) {
        throw new ConflictError("Bu restoran web adresi (slug) zaten kullanılıyor.");
      }

      const now = new Date();
      const restaurantRef = restaurantsCol.doc();

      const payload = stripUndefined({
        ownerId: input.ownerId,
        name: input.name,
        slug: input.slug,
        description: input.description ?? "",
        currency: input.currency,
        logo: input.logo ?? null,
        coverImage: input.coverImage ?? null,
        branding: {
          ...DEFAULT_RESTAURANT_BRANDING,
          ...input.branding,
        },
        location: {
          ...DEFAULT_RESTAURANT_LOCATION,
          ...input.location,
        },
        workingHours: {
          ...DEFAULT_WEEKLY_WORKING_HOURS,
          ...input.workingHours,
        },
        contacts: {
          ...DEFAULT_RESTAURANT_CONTACTS,
          ...input.contacts,
          socialLinks: {
            ...DEFAULT_RESTAURANT_CONTACTS.socialLinks,
            ...input.contacts?.socialLinks,
          },
        },
        isActive: input.isActive ?? true,
        enabledLocales: normalizeEnabledLocales(input.enabledLocales),
        guestFeatures: input.guestFeatures,
        translations: input.translations,
        createdAt: now,
        updatedAt: now,
      });

      tx.set(restaurantRef, payload);
      tx.set(slugRef, {
        restaurantId: restaurantRef.id,
        ownerId: input.ownerId,
        createdAt: now,
      });

      return mapRestaurant(restaurantRef.id, payload);
    });
  }

  async update(
    id: string,
    ownerId: string,
    input: UpdateRestaurantInput,
  ): Promise<Restaurant> {
    const db = getFirestoreDb();
    const restaurantRef = db.collection(COLLECTIONS.RESTAURANTS).doc(id);
    const slugsCol = db.collection(COLLECTIONS.RESTAURANT_SLUGS);

    return db.runTransaction(async (tx) => {
      const doc = await tx.get(restaurantRef);
      if (!doc.exists) {
        throw new NotFoundError("Restoran bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Restoran bulunamadı.");
      }

      const existing = mapRestaurant(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu restoranı güncelleme yetkiniz yok.");
      }

      const isSlugChanging =
        input.slug !== undefined && input.slug !== existing.slug;
      const newSlugRef = isSlugChanging && input.slug ? slugsCol.doc(input.slug) : null;

      if (newSlugRef) {
        const newSlugDoc = await tx.get(newSlugRef);
        if (newSlugDoc.exists && newSlugDoc.data()?.restaurantId !== id) {
          throw new ConflictError("Bu restoran web adresi (slug) zaten kullanılıyor.");
        }
      }

      const now = new Date();
      const updates = stripUndefined({
        ...input,
        updatedAt: now,
      });

      tx.update(restaurantRef, updates);

      if (isSlugChanging && input.slug && newSlugRef) {
        const oldSlugRef = slugsCol.doc(existing.slug);
        tx.delete(oldSlugRef);
        tx.set(newSlugRef, {
          restaurantId: id,
          ownerId,
          createdAt: now,
        });
      }

      return mapRestaurant(id, {
        ...existingData,
        ...updates,
      });
    });
  }

  async updateLocaleTranslation(
    restaurantId: string,
    ownerId: string,
    locale: TargetLocaleCode,
    fields: { slogan?: string },
  ): Promise<void> {
    if (!isTargetLocaleCode(locale)) {
      throw new ValidationError("Geçersiz hedef dil kodu.");
    }

    const db = getFirestoreDb();
    const restaurantRef = db
      .collection(COLLECTIONS.RESTAURANTS)
      .doc(restaurantId);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(restaurantRef);
      if (!doc.exists) {
        throw new NotFoundError("Restoran bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData || existingData.ownerId !== ownerId) {
        throw new ForbiddenError("Bu restoranı güncelleme yetkiniz yok.");
      }

      const trimmedSlogan = fields.slogan?.trim();
      const localePayload = trimmedSlogan ? { description: trimmedSlogan } : {};

      tx.update(restaurantRef, {
        [`translations.${locale}`]: localePayload,
        updatedAt: new Date(),
      });
    });
  }

  async updateEnabledLocales(
    restaurantId: string,
    ownerId: string,
    enabledLocales: LocaleCode[],
  ): Promise<LocaleCode[]> {
    const normalized = normalizeEnabledLocales(enabledLocales);
    const db = getFirestoreDb();
    const restaurantRef = db
      .collection(COLLECTIONS.RESTAURANTS)
      .doc(restaurantId);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(restaurantRef);
      if (!doc.exists) {
        throw new NotFoundError("Restoran bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData || existingData.ownerId !== ownerId) {
        throw new ForbiddenError("Bu restoranı güncelleme yetkiniz yok.");
      }

      tx.update(restaurantRef, {
        enabledLocales: normalized,
        updatedAt: new Date(),
      });
    });

    return normalized;
  }

  async delete(id: string, ownerId: string): Promise<void> {
    const db = getFirestoreDb();
    const restaurantRef = db.collection(COLLECTIONS.RESTAURANTS).doc(id);
    const slugsCol = db.collection(COLLECTIONS.RESTAURANT_SLUGS);

    await db.runTransaction(async (tx) => {
      const doc = await tx.get(restaurantRef);
      if (!doc.exists) {
        throw new NotFoundError("Restoran bulunamadı.");
      }

      const existingData = doc.data();
      if (!existingData) {
        throw new NotFoundError("Restoran bulunamadı.");
      }

      const existing = mapRestaurant(doc.id, existingData);
      if (existing.ownerId !== ownerId) {
        throw new ForbiddenError("Bu restoranı silme yetkiniz yok.");
      }

      tx.delete(restaurantRef);
      if (existing.slug) {
        tx.delete(slugsCol.doc(existing.slug));
      }
    });
  }
}
