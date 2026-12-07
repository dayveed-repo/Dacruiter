"use client";
import {
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import React, { Dispatch, SetStateAction, useState } from "react";
import toast from "react-hot-toast";
import { refreshUser } from "@/app/hooks/getUser";
import Spinner from "../Spinner";
import { Skeleton } from "../ui/Skeleton";

const StripeCheckout = ({
  clientSecret,
  amount,
  onClose,
  setrefreshHistory,
}: {
  clientSecret: string;
  amount: number;
  credits: number;
  onClose?: () => void;
  setrefreshHistory: Dispatch<SetStateAction<number>>;
}) => {
  const stripe = useStripe();
  const elements = useElements();

  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");

    if (!stripe || !elements) {
      return;
    }

    const { error: submitError } = await elements.submit();

    if (submitError) {
      setErrorMessage(
        submitError?.message || "An error occurred while processing payment"
      );
      setLoading(false);
      return;
    }

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret,
      redirect: "if_required",
      confirmParams: {
        return_url: `https://www.${window.location.hostname}`,
      },
    });

    if (error) {
      // Only reached on an immediate error confirming the payment, e.g. incomplete card details.
      setErrorMessage(error.message || "Failed to process payment");
      toast.error("Failed to process payment");
    } else {
      if (onClose) {
        onClose();
      }

      toast.success("Your payment was processed successfully");
      console.log("PaymentIntent:", paymentIntent);
      if (setrefreshHistory) {
        setrefreshHistory(Math.random());
      }
      // Credits are added by the payment webhook, so give it a moment.
      setTimeout(refreshUser, 3000);
    }

    setLoading(false);
  };

  return (
    <>
      {!clientSecret || !stripe || !elements ? (
        <div role="status" aria-label="Loading payment form" className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <PaymentElement />

          {errorMessage && <p className="error-text !mt-0">{errorMessage}</p>}

          <button className="btn btn-lg w-full" type="submit" disabled={loading}>
            {loading ? (
              <>
                <Spinner /> Processing…
              </>
            ) : (
              `Pay $${amount.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            )}
          </button>
        </form>
      )}
    </>
  );
};

export default StripeCheckout;
