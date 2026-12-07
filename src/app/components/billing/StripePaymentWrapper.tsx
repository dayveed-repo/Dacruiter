"use client";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { convertToSubcurrency } from "@/app/helpers/general";
import StripeCheckout from "./StripeCheckout";
import { Dispatch, SetStateAction } from "react";

if (process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY === undefined) {
  throw new Error("NEXT_PUBLIC_STRIPE_PUBLIC_KEY is not defined");
}
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY);

const StripePaymentWrapper = ({
  credits,
  clientSecret,
  onClose,
  setrefreshHistory,
}: {
  credits: number;
  clientSecret: string;
  onClose?: () => void;
  setrefreshHistory: Dispatch<SetStateAction<number>>;
}) => {
  const amount = credits * 1.5;

  return (
    <Elements
      stripe={stripePromise}
      options={{
        mode: "payment",
        amount: convertToSubcurrency(amount),
        currency: "usd",
        appearance: {
          theme: "night",
          variables: {
            colorPrimary: "#c6f432",
            colorBackground: "#0e1117",
            colorText: "#e7e9ee",
            colorTextSecondary: "#8b91a0",
            colorDanger: "#f2716b",
            borderRadius: "8px",
            fontFamily: "Inter, system-ui, sans-serif",
          },
        },
      }}
    >
      <StripeCheckout
        clientSecret={clientSecret}
        amount={amount}
        credits={credits}
        onClose={onClose}
        setrefreshHistory={setrefreshHistory}
      />
    </Elements>
  );
};

export default StripePaymentWrapper;
