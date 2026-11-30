import {
  createAdapterFactory,
  type CleanedWhere,
  type CustomAdapter,
  type DBAdapterDebugLogOption,
} from "better-auth/adapters";
import {
  Timestamp,
  type CollectionReference,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { getFirestoreDb } from "@/infrastructure/firestore/client";

const COLLECTION_MAP: Record<string, string> = {
  user: "auth_users",
  users: "auth_users",
  session: "auth_sessions",
  sessions: "auth_sessions",
  account: "auth_accounts",
  accounts: "auth_accounts",
  verification: "auth_verifications",
  verifications: "auth_verifications",
};

const MAX_BATCH_SIZE = 450;

type FirestoreRecord = Record<string, unknown>;

function resolveCollectionName(model: string, modelKey?: string): string {
  const candidates = [modelKey, model].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  for (const candidate of candidates) {
    const normalized = candidate.trim().toLowerCase();
    const mapped = COLLECTION_MAP[normalized];
    if (mapped) {
      return mapped;
    }
  }

  const fallbackSource = (modelKey || model || "unknown").trim().toLowerCase();
  const sanitized = fallbackSource
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const safeName = sanitized.length > 0 ? sanitized : "unknown";

  return safeName.startsWith("auth_") ? safeName : `auth_${safeName}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTimestampLike(value: unknown): value is { toDate: () => Date } {
  return (
    isRecord(value) &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  );
}

function convertTimestampsToDates(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (isTimestampLike(value)) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (Array.isArray(value)) {
    return value.map((item) => convertTimestampsToDates(item));
  }
  if (isRecord(value)) {
    const result: FirestoreRecord = {};
    for (const [key, entryValue] of Object.entries(value)) {
      result[key] = convertTimestampsToDates(entryValue);
    }
    return result;
  }
  return value;
}

function deserializeDoc(id: string, data: DocumentData): FirestoreRecord {
  const converted = convertTimestampsToDates(data);
  const record = isRecord(converted) ? converted : {};
  return {
    ...record,
    id: typeof record.id === "string" && record.id.length > 0 ? record.id : id,
  };
}

function cleanFirestoreValue(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value instanceof Date || value instanceof Timestamp) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => cleanFirestoreValue(item))
      .filter((item) => item !== undefined);
  }
  if (isRecord(value)) {
    return serializeForFirestore(value);
  }
  return value;
}

function serializeForFirestore(data: Record<string, unknown>): FirestoreRecord {
  const result: FirestoreRecord = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) {
      continue;
    }
    const cleaned = cleanFirestoreValue(value);
    if (cleaned !== undefined) {
      result[key] = cleaned;
    }
  }
  return result;
}

function normalizeComparable(value: unknown): number | string | boolean | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Timestamp) {
    return value.toDate().getTime();
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  if (isTimestampLike(value)) {
    return value.toDate().getTime();
  }
  if (
    typeof value === "number" ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  return String(value);
}

function areValuesEqual(
  left: unknown,
  right: unknown,
  insensitive: boolean,
): boolean {
  if (left == null && right == null) {
    return true;
  }
  if (left == null || right == null) {
    return false;
  }
  if (insensitive && typeof left === "string" && typeof right === "string") {
    return left.toLowerCase() === right.toLowerCase();
  }
  return normalizeComparable(left) === normalizeComparable(right);
}

function isValueInList(
  recordValue: unknown,
  listValue: unknown,
  insensitive: boolean,
): boolean {
  if (!Array.isArray(listValue)) {
    return false;
  }
  return listValue.some((item) =>
    areValuesEqual(recordValue, item, insensitive),
  );
}

function compareOrderValues(left: unknown, right: unknown): number | null {
  if (left == null || right == null) {
    return null;
  }
  const normalizedLeft = normalizeComparable(left);
  const normalizedRight = normalizeComparable(right);
  if (normalizedLeft === null || normalizedRight === null) {
    return null;
  }
  if (
    typeof normalizedLeft === "number" &&
    typeof normalizedRight === "number"
  ) {
    return normalizedLeft - normalizedRight;
  }
  if (
    typeof normalizedLeft === "string" &&
    typeof normalizedRight === "string"
  ) {
    return normalizedLeft.localeCompare(normalizedRight);
  }
  if (normalizedLeft < normalizedRight) {
    return -1;
  }
  if (normalizedLeft > normalizedRight) {
    return 1;
  }
  return 0;
}

function evaluateClause(
  record: FirestoreRecord,
  clause: CleanedWhere,
): boolean {
  const { field, value, operator, mode } = clause;
  const recordValue = record[field];
  const insensitive = mode === "insensitive";

  switch (operator) {
    case "eq":
      return areValuesEqual(recordValue, value, insensitive);
    case "ne":
      return !areValuesEqual(recordValue, value, insensitive);
    case "gt": {
      const cmp = compareOrderValues(recordValue, value);
      return cmp !== null && cmp > 0;
    }
    case "gte": {
      const cmp = compareOrderValues(recordValue, value);
      return cmp !== null && cmp >= 0;
    }
    case "lt": {
      const cmp = compareOrderValues(recordValue, value);
      return cmp !== null && cmp < 0;
    }
    case "lte": {
      const cmp = compareOrderValues(recordValue, value);
      return cmp !== null && cmp <= 0;
    }
    case "in":
      return isValueInList(recordValue, value, insensitive);
    case "not_in":
      return !isValueInList(recordValue, value, insensitive);
    case "contains": {
      if (typeof recordValue !== "string" || typeof value !== "string") {
        return false;
      }
      return insensitive
        ? recordValue.toLowerCase().includes(value.toLowerCase())
        : recordValue.includes(value);
    }
    case "starts_with": {
      if (typeof recordValue !== "string" || typeof value !== "string") {
        return false;
      }
      return insensitive
        ? recordValue.toLowerCase().startsWith(value.toLowerCase())
        : recordValue.startsWith(value);
    }
    case "ends_with": {
      if (typeof recordValue !== "string" || typeof value !== "string") {
        return false;
      }
      return insensitive
        ? recordValue.toLowerCase().endsWith(value.toLowerCase())
        : recordValue.endsWith(value);
    }
    default:
      return areValuesEqual(recordValue, value, insensitive);
  }
}

function evaluateWhere(
  record: FirestoreRecord,
  where: CleanedWhere[] | undefined,
): boolean {
  if (!where || where.length === 0) {
    return true;
  }

  let result = evaluateClause(record, where[0]);
  for (let i = 1; i < where.length; i++) {
    const clause = where[i];
    const clauseResult = evaluateClause(record, clause);
    if (clause.connector === "OR") {
      result = result || clauseResult;
    } else {
      result = result && clauseResult;
    }
  }
  return result;
}

function sortRecords(
  records: FirestoreRecord[],
  sortBy?: { field: string; direction: "asc" | "desc" },
): FirestoreRecord[] {
  if (!sortBy) {
    return records;
  }

  const sorted = [...records];
  sorted.sort((a, b) => {
    const aValue = a[sortBy.field];
    const bValue = b[sortBy.field];
    let comparison = 0;

    if (aValue == null && bValue == null) {
      comparison = 0;
    } else if (aValue == null) {
      comparison = -1;
    } else if (bValue == null) {
      comparison = 1;
    } else if (aValue instanceof Date && bValue instanceof Date) {
      comparison = aValue.getTime() - bValue.getTime();
    } else if (typeof aValue === "number" && typeof bValue === "number") {
      comparison = aValue - bValue;
    } else if (typeof aValue === "boolean" && typeof bValue === "boolean") {
      comparison = aValue === bValue ? 0 : aValue ? 1 : -1;
    } else if (typeof aValue === "string" && typeof bValue === "string") {
      comparison = aValue.localeCompare(bValue);
    } else {
      comparison = String(aValue).localeCompare(String(bValue));
    }

    return sortBy.direction === "asc" ? comparison : -comparison;
  });

  return sorted;
}

interface MatchedDoc {
  snapshot: QueryDocumentSnapshot<DocumentData>;
  data: FirestoreRecord;
}

async function queryMatchingDocs(
  col: CollectionReference<DocumentData>,
  where: CleanedWhere[] | undefined,
): Promise<MatchedDoc[]> {
  const clauses = where ?? [];

  if (
    clauses.length === 1 &&
    clauses[0].field === "id" &&
    clauses[0].operator === "eq" &&
    clauses[0].mode !== "insensitive" &&
    typeof clauses[0].value === "string" &&
    clauses[0].value.length > 0
  ) {
    const docSnap = await col.doc(clauses[0].value).get();
    if (!docSnap.exists) {
      return [];
    }
    const rawData = docSnap.data();
    if (!rawData) {
      return [];
    }
    return [
      {
        snapshot: docSnap as QueryDocumentSnapshot<DocumentData>,
        data: deserializeDoc(docSnap.id, rawData),
      },
    ];
  }

  let query: Query<DocumentData> = col;
  const allAnd = clauses.every((clause, index) =>
    index === 0 ? true : clause.connector !== "OR",
  );

  if (allAnd && clauses.length > 0) {
    let pushedEqCount = 0;

    for (const clause of clauses) {
      if (
        clause.operator === "eq" &&
        clause.mode !== "insensitive" &&
        clause.field !== "id" &&
        clause.value !== undefined
      ) {
        query = query.where(clause.field, "==", clause.value);
        pushedEqCount++;
      }
    }

    if (pushedEqCount === 0) {
      const rangeOrIn = clauses.find(
        (clause) =>
          clause.field !== "id" &&
          clause.mode !== "insensitive" &&
          clause.value !== null &&
          clause.value !== undefined &&
          (clause.operator === "gt" ||
            clause.operator === "gte" ||
            clause.operator === "lt" ||
            clause.operator === "lte" ||
            (clause.operator === "in" &&
              Array.isArray(clause.value) &&
              clause.value.length > 0 &&
              clause.value.length <= 30)),
      );

      if (rangeOrIn) {
        const fsOp =
          rangeOrIn.operator === "gt"
            ? ">"
            : rangeOrIn.operator === "gte"
              ? ">="
              : rangeOrIn.operator === "lt"
                ? "<"
                : rangeOrIn.operator === "lte"
                  ? "<="
                  : "in";
        query = query.where(rangeOrIn.field, fsOp, rangeOrIn.value);
      }
    }
  }

  const snapshot = await query.get();
  const matched: MatchedDoc[] = [];

  for (const docSnap of snapshot.docs) {
    const data = deserializeDoc(docSnap.id, docSnap.data());
    if (evaluateWhere(data, clauses)) {
      matched.push({ snapshot: docSnap, data });
    }
  }

  return matched;
}

export interface FirestoreAdapterConfig {
  debugLogs?: DBAdapterDebugLogOption;
}

export const firestoreAdapter = (config?: FirestoreAdapterConfig) =>
  createAdapterFactory({
    config: {
      adapterId: "firestore",
      adapterName: "Firestore Adapter",
      usePlural: false,
      debugLogs: config?.debugLogs ?? false,
      supportsJSON: true,
      supportsDates: true,
      supportsBooleans: true,
      supportsArrays: true,
      supportsNumericIds: false,
      supportsUUIDs: false,
      transaction: false,
    },
    adapter: (): CustomAdapter => {
      return {
        create: async ({ data, model, modelKey }) => {
          const db = getFirestoreDb();
          const collectionName = resolveCollectionName(model, modelKey);
          const col = db.collection(collectionName);

          const providedId =
            typeof data.id === "string" && data.id.length > 0
              ? data.id
              : undefined;
          const docRef = providedId ? col.doc(providedId) : col.doc();

          const payload = serializeForFirestore({
            ...data,
            id: docRef.id,
          });

          await docRef.set(payload);
          return deserializeDoc(docRef.id, payload) as typeof data;
        },

        findOne: async <T>({
          model,
          modelKey,
          where,
        }: {
          model: string;
          modelKey?: string;
          where: CleanedWhere[];
        }): Promise<T | null> => {
          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));
          const matched = await queryMatchingDocs(col, where);
          if (matched.length === 0) {
            return null;
          }
          return matched[0].data as T;
        },

        findMany: async <T>({
          model,
          modelKey,
          where,
          limit,
          sortBy,
          offset,
        }: {
          model: string;
          modelKey?: string;
          where?: CleanedWhere[];
          limit: number;
          sortBy?: { field: string; direction: "asc" | "desc" };
          offset?: number;
        }): Promise<T[]> => {
          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));
          const matched = await queryMatchingDocs(col, where);

          let records = sortRecords(
            matched.map((item) => item.data),
            sortBy,
          );

          if (offset !== undefined && offset > 0) {
            records = records.slice(offset);
          }
          if (limit !== undefined && limit >= 0) {
            records = records.slice(0, limit);
          }

          return records as T[];
        },

        update: async <T>({
          model,
          modelKey,
          where,
          update,
        }: {
          model: string;
          modelKey?: string;
          where: CleanedWhere[];
          update: T;
        }): Promise<T | null> => {
          if (!where || where.length === 0) {
            return null;
          }

          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));
          const matched = await queryMatchingDocs(col, where);
          if (matched.length === 0) {
            return null;
          }

          const target = matched[0];
          const sanitizedUpdate = serializeForFirestore(
            isRecord(update) ? update : {},
          );

          if (Object.keys(sanitizedUpdate).length > 0) {
            await target.snapshot.ref.set(sanitizedUpdate, { merge: true });
          }

          return deserializeDoc(target.snapshot.id, {
            ...target.data,
            ...sanitizedUpdate,
          }) as T;
        },

        updateMany: async ({ model, modelKey, where, update }) => {
          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));
          const matched = await queryMatchingDocs(col, where);
          if (matched.length === 0) {
            return 0;
          }

          const sanitizedUpdate = serializeForFirestore(update);
          if (Object.keys(sanitizedUpdate).length === 0) {
            return matched.length;
          }

          for (let i = 0; i < matched.length; i += MAX_BATCH_SIZE) {
            const chunk = matched.slice(i, i + MAX_BATCH_SIZE);
            const batch = db.batch();
            for (const item of chunk) {
              batch.set(item.snapshot.ref, sanitizedUpdate, { merge: true });
            }
            await batch.commit();
          }

          return matched.length;
        },

        delete: async ({ model, modelKey, where }) => {
          if (!where || where.length === 0) {
            return;
          }

          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));
          const matched = await queryMatchingDocs(col, where);
          if (matched.length === 0) {
            return;
          }

          await matched[0].snapshot.ref.delete();
        },

        deleteMany: async ({ model, modelKey, where }) => {
          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));
          const matched = await queryMatchingDocs(col, where);
          if (matched.length === 0) {
            return 0;
          }

          for (let i = 0; i < matched.length; i += MAX_BATCH_SIZE) {
            const chunk = matched.slice(i, i + MAX_BATCH_SIZE);
            const batch = db.batch();
            for (const item of chunk) {
              batch.delete(item.snapshot.ref);
            }
            await batch.commit();
          }

          return matched.length;
        },

        count: async ({ model, modelKey, where }) => {
          const db = getFirestoreDb();
          const col = db.collection(resolveCollectionName(model, modelKey));

          if (!where || where.length === 0) {
            const aggregate = await col.count().get();
            return aggregate.data().count;
          }

          const matched = await queryMatchingDocs(col, where);
          return matched.length;
        },
      };
    },
  });
