declare module "midtrans-client" {
  type SnapOptions = {
    isProduction: boolean;
    serverKey: string;
    clientKey?: string;
  };

  type TransactionPayload = {
    transaction_details: {
      order_id: string;
      gross_amount: number;
    };
    customer_details?: {
      first_name?: string;
      email?: string;
      phone?: string;
      billing_address?: {
        address?: string;
      };
    };
    item_details?: Array<{
      id: string;
      name: string;
      price: number;
      quantity: number;
    }>;
    enabled_payments?: string[];
  };

  interface SnapInstance {
    createTransaction(payload: TransactionPayload): Promise<{
      token: string;
      redirect_url: string;
    }>;
  }

  const midtransClient: {
    Snap: new (options: SnapOptions) => SnapInstance;
    CoreApi: new (options: SnapOptions) => {
      transaction: {
        status(transactionId: string): Promise<{
          transaction_status: string;
          fraud_status?: string;
          payment_type?: string;
          transaction_id?: string;
          gross_amount: string;
          status_code: string;
          order_id: string;
          signature_key?: string;
        }>;
        cancel(transactionId: string): Promise<{
          status_code: string;
          transaction_status?: string;
          order_id?: string;
        }>;
        expire(transactionId: string): Promise<{
          status_code: string;
          transaction_status?: string;
          order_id?: string;
        }>;
      };
    };
  };

  export default midtransClient;
}
