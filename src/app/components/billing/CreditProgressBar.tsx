const CreditProgressBar = ({
  totalCredits,
  totalUsed,
}: {
  totalCredits: number;
  totalUsed: number;
}) => {
  const pct = totalCredits > 0 ? Math.min(100, Math.max(0, (totalUsed / totalCredits) * 100)) : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between text-[13px]">
        <span>
          <span className="num text-white">{Number(totalUsed).toLocaleString()}</span>{" "}
          <span className="text-mute">total used credits</span>
        </span>
        <span>
          <span className="num text-white">{Number(totalCredits).toLocaleString()}</span>{" "}
          <span className="text-mute">total credit limit</span>
        </span>
      </div>

      <div
        className="h-2.5 overflow-hidden rounded-[5px] bg-hair"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={totalCredits}
        aria-valuenow={totalUsed}
        aria-label="Credits used"
      >
        <div className="h-full rounded-[5px] bg-signal" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export default CreditProgressBar;
