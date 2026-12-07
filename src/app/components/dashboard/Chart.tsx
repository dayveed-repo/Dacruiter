import { supabase } from "@/app/config/superbase.config";
import useUser from "@/app/hooks/getUser";
import moment from "moment";
import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Skeleton } from "../ui/Skeleton";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const Chart = () => {
  const [user] = useUser();
  const [fetchingData, setfetchingData] = useState(true);
  const [chartData, setchartData] = useState<{ name: string; amt: number }[]>(
    MONTHS.map((name) => ({ name, amt: 0 }))
  );
  const year = Number(moment().format("YYYY"));

  const fetchDashboardData = async () => {
    setfetchingData(true);
    const { data: user_interviews_in_current_year } = await supabase.rpc(
      "count_user_interviews_by_month",
      {
        supabase_user_id: user.supabaseUserId,
        year_input: year,
      }
    );

    if (user_interviews_in_current_year && user_interviews_in_current_year?.length) {
      let charts = MONTHS.map((name) => ({ name, amt: 0 }));
      user_interviews_in_current_year.forEach((item: any) => {
        if (item.month) {
          const month = moment(`${item.month || ""}-01`).format("MMM");
          charts = charts.map((chart) =>
            chart.name === month ? { ...chart, amt: item.total_interviews || 0 } : chart
          );
        }
      });
      setchartData(charts);
    }

    setfetchingData(false);
  };

  useEffect(() => {
    if (user.id) {
      fetchDashboardData();
    }
  }, [user.id]);

  return (
    <section className="panel flex flex-col gap-3.5 px-[22px] py-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Interviews created in {year}</h2>
        <span className="num text-xs text-mute">per month</span>
      </div>

      {fetchingData ? (
        <div role="status" aria-label="Loading chart" className="flex h-[250px] items-end gap-2">
          {[40, 55, 30, 70, 45, 85, 60, 35, 75, 50, 65, 90].map((h, i) => (
            <Skeleton key={i} className="flex-1" />
          ))}
        </div>
      ) : (
        <div className="h-[250px] w-full" role="img" aria-label={`Area chart of interviews created per month in ${year}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, left: -20, right: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="signalFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c6f432" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#c6f432" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1c2029" vertical={false} />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#8b91a0", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#8b91a0", fontSize: 11, fontFamily: "var(--font-jetbrains)" }}
              />
              <Tooltip
                cursor={{ stroke: "#2a303d" }}
                contentStyle={{
                  background: "#1a1f2a",
                  border: "1px solid #2a303d",
                  borderRadius: 10,
                  color: "#e7e9ee",
                  fontSize: 13,
                }}
                labelStyle={{ color: "#8b91a0" }}
                itemStyle={{ color: "#c6f432" }}
                formatter={(v) => [v as number, "Interviews"]}
              />
              <Area
                type="monotone"
                dataKey="amt"
                stroke="#c6f432"
                strokeWidth={2}
                fill="url(#signalFill)"
                activeDot={{ r: 4, fill: "#c6f432", stroke: "#0b0d12", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

export default Chart;
