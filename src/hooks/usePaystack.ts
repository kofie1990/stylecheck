"use client";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    PaystackPop: any;
  }
}

function loadPaystackScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.PaystackPop) { resolve(); return; }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paystack script"));
    document.head.appendChild(script);
  });
}

export interface PaystackConfig {
  email: string;
  amountGHS: number; // in GHS – we'll convert to pesewas (x100)
  reference?: string;
  onSuccess: (reference: string) => void;
  onCancel?: () => void;
}

export async function openPaystack(config: PaystackConfig) {
  await loadPaystackScript();

  const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
  if (!publicKey) throw new Error("NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY is not set");

  const reference = config.reference || `stylecheck_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const handler = window.PaystackPop.setup({
    key: publicKey,
    email: config.email,
    amount: config.amountGHS * 100, // Paystack uses pesewas
    currency: "GHS",
    ref: reference,
    callback: (response: { reference: string }) => {
      config.onSuccess(response.reference);
    },
    onClose: () => {
      config.onCancel?.();
    },
  });

  handler.openIframe();
}
