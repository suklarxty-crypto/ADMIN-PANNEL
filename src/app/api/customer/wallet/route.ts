import { NextResponse } from "next/server";
import { requireUserApi, serverError } from "@/lib/api";
import {
  getWallet,
  listDeposits,
  listWalletTransactions,
  MAX_DEPOSIT_PAISE,
  MIN_DEPOSIT_PAISE,
  UPI_ID,
  UPI_PAYEE_NAME,
} from "@/lib/wallet";

export const dynamic = "force-dynamic";

/** Wallet balance, ledger and deposit history for the signed-in customer. */
export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const [wallet, transactions, deposits] = await Promise.all([
      getWallet(auth.session.userId),
      listWalletTransactions(auth.session.userId, 50),
      listDeposits({ userId: auth.session.userId, limit: 50 }),
    ]);

    return NextResponse.json({
      data: {
        wallet,
        transactions,
        deposits,
        upi: {
          payeeName: UPI_PAYEE_NAME,
          upiId: UPI_ID,
          minAmount: MIN_DEPOSIT_PAISE,
          maxAmount: MAX_DEPOSIT_PAISE,
          currency: "INR",
        },
      },
    });
  } catch (error) {
    return serverError(error);
  }
}
