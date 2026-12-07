import { supabase } from "@/app/config/superbase.config";
import useUser from "@/app/hooks/getUser";
import { useEffect, useRef, useState } from "react";
import moment from "moment";
import { Tag } from "../ui/Tag";
import { Skeleton } from "../ui/Skeleton";

const PAGE_SIZE = 12;

const PaymentHistory = ({ refreshHistory }: { refreshHistory?: number }) => {
  const [payments, setpayments] = useState<{ [key: string]: any }[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);
  const [user] = useUser();

  const fetchPayments = async (loadMore = false) => {
    if (!user.supabaseUserId) return;
    const mine = ++requestId.current;
    loadMore ? setLoadingMore(true) : setLoading(true);

    const offset = loadMore ? payments.length : 0;

    const { data, count, error } = await supabase
      .from("payments")
      .select("*", { count: "exact" })
      .eq("supabaseUserId", user.supabaseUserId)
      .order("createdAt", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (mine !== requestId.current) return;

    if (!error && data) {
      const rows = data.map((payment) => ({
        id: payment.id,
        invoiceNumber: payment.invoiceNumber || "",
        amount: payment.amount || 0,
        status: payment.status,
        numOfCredits: payment.creditsPurchased,
        dateIssued: payment.createdAt,
      }));
      setpayments((prev) => (loadMore ? [...prev, ...rows] : rows));
      setTotal(count || 0);
    } else {
      console.error("Error fetching payments:", error);
    }

    setLoading(false);
    setLoadingMore(false);
  };

  useEffect(() => {
    if (user.id) fetchPayments(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, refreshHistory]);

  const th = "cap px-[22px] py-3 text-left font-medium border-b border-edge";

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse">
          <thead>
            <tr>
              <th className={th}>Invoice ID</th>
              <th className={th}>Amount</th>
              <th className={th}>Credits purchased</th>
              <th className={th}>Status</th>
              <th className={th}>Date issued</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="border-b border-hair last:border-0" aria-hidden>
                    {[96, 56, 32, 56, 80].map((w, j) => (
                      <td key={j} className="px-[22px] py-4">
                        <div className="skeleton h-3.5" style={{ width: w }} />
                      </td>
                    ))}
                  </tr>
                ))
              : payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-hair last:border-0">
                    <td className="num px-[22px] py-3.5 text-[13px] text-[#d3d6dd]">
                      {payment.invoiceNumber}
                    </td>
                    <td className="num px-[22px] py-3.5 text-[13px] text-white">
                      $
                      {Number(payment.amount).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="num px-[22px] py-3.5 text-[13px] text-[#d3d6dd]">
                      {payment.numOfCredits}
                    </td>
                    <td className="px-[22px] py-3.5">
                      <Tag
                        tone={
                          payment.status === "paid"
                            ? "ok"
                            : payment.status === "failed"
                            ? "bad"
                            : "warn"
                        }
                      >
                        {payment.status}
                      </Tag>
                    </td>
                    <td className="num whitespace-nowrap px-[22px] py-3.5 text-[13px] text-[#d3d6dd]">
                      {moment(payment.dateIssued).format("DD MMM YYYY")}
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!loading && payments.length === 0 && (
        <p className="border-t border-hair px-[22px] py-8 text-center text-sm text-mute">
          No payments yet.
        </p>
      )}

      {!loading && payments.length < total && (
        <div className="flex justify-center border-t border-hair p-3.5">
          <button
            onClick={() => fetchPayments(true)}
            disabled={loadingMore}
            className="btn-secondary h-9"
          >
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
};

export default PaymentHistory;
