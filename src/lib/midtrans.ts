import crypto from "node:crypto";

import midtransClient from "midtrans-client";

function getEnv(
  name:
    | "MIDTRANS_SERVER_KEY"
    | "NEXT_PUBLIC_MIDTRANS_CLIENT_KEY"
    | "NEXT_PUBLIC_APP_URL",
) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing env.${name}`);
  }

  return value;
}

export const midtransServerKey = getEnv("MIDTRANS_SERVER_KEY");
export const midtransClientKey = getEnv("NEXT_PUBLIC_MIDTRANS_CLIENT_KEY");
export const appUrl = getEnv("NEXT_PUBLIC_APP_URL");
export const midtransIsProduction =
  process.env.MIDTRANS_IS_PRODUCTION === "true";
const MIDTRANS_ORDER_ID_SEPARATOR = "--mt-";

export function createMidtransSnapClient() {
  return new midtransClient.Snap({
    isProduction: midtransIsProduction,
    serverKey: midtransServerKey,
    clientKey: midtransClientKey,
  });
}

export function createMidtransCoreApiClient() {
  return new midtransClient.CoreApi({
    isProduction: midtransIsProduction,
    serverKey: midtransServerKey,
    clientKey: midtransClientKey,
  });
}

export function createMidtransOrderId(orderNumber: string) {
  return `${orderNumber}${MIDTRANS_ORDER_ID_SEPARATOR}${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
}

export function getOrderNumberFromMidtransOrderId(midtransOrderId: string) {
  if (!midtransOrderId.includes(MIDTRANS_ORDER_ID_SEPARATOR)) {
    return midtransOrderId;
  }

  return midtransOrderId.split(MIDTRANS_ORDER_ID_SEPARATOR)[0] ?? midtransOrderId;
}

export function getMidtransSnapScriptUrl() {
  return midtransIsProduction
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

export function verifyMidtransSignature(payload: {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}) {
  const signature = crypto
    .createHash("sha512")
    .update(
      `${payload.order_id}${payload.status_code}${payload.gross_amount}${midtransServerKey}`,
    )
    .digest("hex");

  return signature === payload.signature_key;
}

export function mapMidtransTransactionStatus(
  transactionStatus: string,
  fraudStatus?: string,
) {
  if (transactionStatus === "capture") {
    return fraudStatus === "challenge" ? "unpaid" : "paid";
  }

  if (transactionStatus === "settlement") {
    return "paid";
  }

  if (
    transactionStatus === "pending" ||
    transactionStatus === "deny" ||
    transactionStatus === "cancel" ||
    transactionStatus === "expire" ||
    transactionStatus === "failure"
  ) {
    return "unpaid";
  }

  return "unpaid";
}

export function mapMidtransPaymentRecordStatus(
  transactionStatus: string,
  fraudStatus?: string,
) {
  if (transactionStatus === "capture") {
    return fraudStatus === "challenge" ? "pending" : "success";
  }

  if (transactionStatus === "settlement") {
    return "success";
  }

  if (transactionStatus === "pending") {
    return "pending";
  }

  if (transactionStatus === "expire") {
    return "expired";
  }

  if (
    transactionStatus === "deny" ||
    transactionStatus === "cancel" ||
    transactionStatus === "failure"
  ) {
    return "failed";
  }

  return "pending";
}
