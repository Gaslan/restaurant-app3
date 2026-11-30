import type { BaseEntity } from "./common";

export type PlanCode = "free" | "pro" | "enterprise";

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled";

export const PLAN_LIMITS: Record<PlanCode, number> = {
  free: 1,
  pro: 5,
  enterprise: 50,
};

export interface Subscription extends BaseEntity {
  userId: string;
  plan: PlanCode;
  status: SubscriptionStatus;
  maxRestaurants: number;
  currentPeriodEnd: Date | null;
  paymentProvider?: string | null;
  providerCustomerId?: string | null;
  providerSubscriptionId?: string | null;
}

export interface UpsertSubscriptionInput {
  userId: string;
  plan: PlanCode;
  status: SubscriptionStatus;
  maxRestaurants?: number;
  currentPeriodEnd?: Date | null;
  paymentProvider?: string | null;
  providerCustomerId?: string | null;
  providerSubscriptionId?: string | null;
}
