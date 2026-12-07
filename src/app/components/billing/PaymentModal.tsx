"use client";
import React, { Dispatch, SetStateAction, useState } from "react";
import toast from "react-hot-toast";
import useUser from "@/app/hooks/getUser";
import StripePaymentWrapper from "./StripePaymentWrapper";
import { LuArrowLeft } from "react-icons/lu";
import Spinner from "../Spinner";

const PRICE = 1.5;
const MIN_CREDITS = 10;
const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const PaymentModal = ({
  onClose,
  setrefreshHistory,
}: {
  onClose?: () => void;
  setrefreshHistory: Dispatch<SetStateAction<number>>;
}) => {
  const [numberOfCredits, setnumberOfCredits] = useState(MIN_CREDITS);
  const [generatingStripeIntent, setgeneratingStripeIntent] = useState(false);
  const [clientSecret, setClientSecret] = useState<any>(null);
  const [showError, setShowError] = useState(false);

  const [user] = useUser();
  const tooFew = !numberOfCredits || numberOfCredits < MIN_CREDITS;

  const generateStripeIntent = async () => {
    if (tooFew) {
      setShowError(true);
      return;
    }

    setgeneratingStripeIntent(true);
    try {
      await fetch("/api/create-payment-intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          numberOfCredits,
          userEmail: user?.email,
          supabaseUserId: user.supabaseUserId,
        }),
      })
        .then((res) => res.json())
        .then((data) => setClientSecret(data.clientSecret));
    } catch (error) {
      toast.error("An error occurred while generating payment link");
      console.log("Error generating stripe intent:" + error);
    }

    setgeneratingStripeIntent(false);
  };

  if (clientSecret)
    return (
      <div className="flex flex-col gap-[18px]">
        <button
          type="button"
          onClick={() => setClientSecret(null)}
          className="-mt-2 inline-flex w-fit cursor-pointer items-center gap-1.5 text-[13px] text-mute hover:text-ink"
        >
          <LuArrowLeft className="text-sm" />
          Change amount
        </button>

        <div className="flex flex-col gap-2.5 rounded-[10px] border border-edge bg-app px-4 py-3.5">
          <div className="flex justify-between text-sm">
            <span className="text-mute">Credits</span>
            <span className="num">{numberOfCredits} credits</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Total amount</span>
            <span className="num text-white">${money(PRICE * numberOfCredits)}</span>
          </div>
        </div>

        <StripePaymentWrapper
          clientSecret={clientSecret}
          credits={numberOfCredits}
          onClose={onClose}
          setrefreshHistory={setrefreshHistory}
        />
      </div>
    );

  return (
    <div className="flex flex-col gap-[18px]">
      <p className="text-sm leading-normal text-mute">
        One credit costs <span className="text-white">${money(PRICE)}</span>. Minimum purchase is{" "}
        {MIN_CREDITS} credits.
      </p>

      <div>
        <label htmlFor="credits" className="label">
          Credits
        </label>
        <input
          id="credits"
          value={numberOfCredits || ""}
          onChange={(e) => setnumberOfCredits(Number(e.target.value))}
          type="number"
          className={`field num !h-[46px] text-[15px] ${showError && tooFew ? "field-invalid" : ""}`}
          min={MIN_CREDITS}
          aria-invalid={showError && tooFew}
        />
        {showError && tooFew && (
          <p className="error-text">Minimum purchase is {MIN_CREDITS} credits.</p>
        )}
      </div>

      <div className="flex items-baseline justify-between rounded-[10px] border border-edge bg-app px-4 py-3.5">
        <span className="text-sm text-mute">You&apos;ll pay</span>
        <span className="num text-2xl text-white">${money(PRICE * (numberOfCredits || 0))}</span>
      </div>

      <div className="flex flex-col gap-2">
        <button
          className="btn btn-lg"
          onClick={generateStripeIntent}
          disabled={generatingStripeIntent}
        >
          {generatingStripeIntent ? (
            <>
              <Spinner /> Processing…
            </>
          ) : (
            "Proceed to payment"
          )}
        </button>
        <button type="button" className="btn-ghost !h-10" onClick={() => onClose?.()}>
          Cancel
        </button>
      </div>
    </div>
  );
};

export default PaymentModal;
