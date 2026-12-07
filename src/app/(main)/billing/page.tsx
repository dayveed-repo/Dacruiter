"use client";
import CreditProgressBar from "@/app/components/billing/CreditProgressBar";
import PaymentHistory from "@/app/components/billing/PaymentHistory";
import PaymentModal from "@/app/components/billing/PaymentModal";
import Modal from "@/app/components/Modal";
import { Skeleton } from "@/app/components/ui/Skeleton";
import useUser from "@/app/hooks/getUser";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";

const Billing = () => {
  const [showModal, setShowModal] = useState(false);
  const [user] = useUser();
  const [refreshHistory, setrefreshHistory] = useState(0);
  const loaded = !!user?.id;
  const used = Math.max(0, (user.totalCredits || 0) - (user.numOfCredits || 0));

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">Billing</h1>
        <button className="btn" onClick={() => setShowModal(true)}>
          <LuPlus className="text-base" strokeWidth={2.4} />
          Buy credits
        </button>
      </div>

      <Modal
        open={showModal}
        title="Buy credits"
        widthClass="max-w-lg"
        onClose={() => setShowModal(false)}
      >
        <PaymentModal onClose={() => setShowModal(false)} setrefreshHistory={setrefreshHistory} />
      </Modal>

      <section className="panel grid items-center gap-9 p-[26px] md:grid-cols-[260px_minmax(0,1fr)]">
        <div>
          <p className="cap">Credits available</p>
          {loaded ? (
            <p className="num mt-3 text-[56px] leading-none text-signal">{user.numOfCredits}</p>
          ) : (
            <Skeleton className="mt-3 h-14 w-24" />
          )}
          <p className="mt-2.5 text-[13px] text-mute">$1.50 per credit</p>
        </div>

        <div className="flex flex-col gap-3">
          {loaded ? (
            <CreditProgressBar totalCredits={user.totalCredits || 0} totalUsed={used} />
          ) : (
            <div role="status" aria-label="Loading credits" className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-2.5 w-full" />
            </div>
          )}
          <p className="text-xs leading-normal text-mute">
            An interview costs 1 to 4 credits depending on how many questions it has. Credits are
            taken when you create it.
          </p>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <h2 className="px-[22px] py-[18px] text-base font-semibold">Payment history</h2>
        <PaymentHistory refreshHistory={refreshHistory} />
      </section>
    </div>
  );
};

export default Billing;
