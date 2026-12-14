import type { DurationPackageId } from "@/types/platform";

/**
 * Future Backend Boundary: Stripe Checkout & Customer Portal
 * Replace simulateDemoPayment with server-created Stripe Checkout Sessions
 * and verified webhook fulfillment before marking orders Paid.
 */
export interface DemoPaymentReceipt {
  id: string;
  orderNumber: string;
  packageId: DurationPackageId;
  amountUsd: number;
  methodLabel: string;
  mode: "demo";
  createdAt: string;
}

export const paymentService = {
  async simulateDemoCheckout(params: {
    orderNumber: string;
    packageId: DurationPackageId;
    amountUsd: number;
    methodLabel?: string;
  }): Promise<DemoPaymentReceipt> {
    return {
      id: `demo_pay_${Date.now()}`,
      orderNumber: params.orderNumber,
      packageId: params.packageId,
      amountUsd: params.amountUsd,
      methodLabel: params.methodLabel || "Demo Checkout Simulation",
      mode: "demo",
      createdAt: new Date().toISOString(),
    };
  },
};
