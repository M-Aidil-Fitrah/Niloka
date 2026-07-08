import "server-only";

import { PaymentStatus, Prisma } from "@/generated/prisma/client";

export type PaymentProvider = `MIDTRANS_MOCK_${PaymentChannel}`;

export type PaymentChannel =
  | "QRIS"
  | "BANK_TRANSFER"
  | "E_WALLET"
  | "CREDIT_CARD"
  | "MANUAL_TRANSFER";

export type PaymentServiceInput = {
  orderId: string;
  amount: number;
  currency: "IDR";
  channel: PaymentChannel;
};

export type MidtransChargeDraft = {
  transactionDetails: {
    orderId: string;
    grossAmount: number;
  };
  enabledPayments: string[];
  creditCard: {
    secure: boolean;
  };
};

export type PaymentServiceResult = {
  provider: PaymentProvider;
  status: "pending";
  externalId: string;
  snapToken: string;
  midtransDraft: MidtransChargeDraft;
};

const midtransPaymentMap: Record<PaymentChannel, string[]> = {
  QRIS: ["qris"],
  BANK_TRANSFER: ["bank_transfer"],
  E_WALLET: ["gopay", "shopeepay"],
  CREDIT_CARD: ["credit_card"],
  MANUAL_TRANSFER: ["bank_transfer"],
};

function normalizePaymentChannel(value: string): PaymentChannel {
  const normalizedValue = value.trim().toUpperCase().replaceAll("-", "_");

  if (
    normalizedValue === "QRIS" ||
    normalizedValue === "BANK_TRANSFER" ||
    normalizedValue === "E_WALLET" ||
    normalizedValue === "CREDIT_CARD" ||
    normalizedValue === "MANUAL_TRANSFER"
  ) {
    return normalizedValue;
  }

  return "QRIS";
}

function getMockPaymentProvider(channel: PaymentChannel): PaymentProvider {
  return `MIDTRANS_MOCK_${channel}`;
}

export function resolvePaymentChannel(value: string): PaymentChannel {
  return normalizePaymentChannel(value);
}

export function buildMidtransChargeDraft(
  input: PaymentServiceInput,
): MidtransChargeDraft {
  return {
    transactionDetails: {
      orderId: input.orderId,
      grossAmount: input.amount,
    },
    enabledPayments: midtransPaymentMap[input.channel],
    creditCard: {
      secure: true,
    },
  };
}

export async function createMockMidtransPayment(
  tx: Prisma.TransactionClient,
  input: PaymentServiceInput,
): Promise<PaymentServiceResult> {
  const externalId = `MT-MOCK-${input.orderId}`;
  const snapToken = `snap-token-mock-${crypto.randomUUID()}`;
  const midtransDraft = buildMidtransChargeDraft(input);

  await tx.payment.create({
    data: {
      orderId: input.orderId,
      provider: getMockPaymentProvider(input.channel),
      status: PaymentStatus.PENDING,
      amount: input.amount,
      currency: input.currency,
      externalId,
      snapToken,
    },
  });

  return {
    provider: getMockPaymentProvider(input.channel),
    status: "pending",
    externalId,
    snapToken,
    midtransDraft,
  };
}
