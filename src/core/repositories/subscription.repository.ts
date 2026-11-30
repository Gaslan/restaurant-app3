import type {
  Subscription,
  UpsertSubscriptionInput,
} from "../domain/subscription";

export interface ISubscriptionRepository {
  findByUserId(userId: string): Promise<Subscription | null>;
  upsert(input: UpsertSubscriptionInput): Promise<Subscription>;
}
