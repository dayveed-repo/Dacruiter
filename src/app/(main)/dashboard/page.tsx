"use client";
import Chart from "@/app/components/dashboard/Chart";
import DashboardCard from "@/app/components/dashboard/DashboardCard";
import { Skeleton } from "@/app/components/ui/Skeleton";
import { supabase } from "@/app/config/superbase.config";
import useUser from "@/app/hooks/getUser";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { LuPlus } from "react-icons/lu";

type Totals = {
  total: number;
  active: number;
  closed: number;
  screened: number;
  passed: number;
};

const Dashboard = () => {
  const [user] = useUser();
  const [fetchingData, setfetchingData] = useState(true);
  const [totals, setTotals] = useState<Totals>({
    total: 0,
    active: 0,
    closed: 0,
    screened: 0,
    passed: 0,
  });

  const fetchDashboardData = async () => {
    setfetchingData(true);
    const { data: user_interview_sessions } = await supabase.rpc("get_user_candidate_totals", {
      user_supabase_id: user.supabaseUserId,
    });

    const { data: user_interviews_by_status } = await supabase.rpc(
      "get_interview_counts_by_status_v2",
      {
        user_supabase_id: user.supabaseUserId,
      }
    );

    const next: Totals = { total: 0, active: 0, closed: 0, screened: 0, passed: 0 };

    if (user_interviews_by_status && user_interviews_by_status[0]) {
      const statusData = user_interviews_by_status[0];
      next.total = statusData?.total || 0;
      next.active = statusData?.active || 0;
      next.closed = statusData?.closed || 0;
    }

    if (user_interview_sessions && user_interview_sessions[0]) {
      const sessionsData = user_interview_sessions[0];
      next.screened = sessionsData?.total_sessions || 0;
      next.passed = sessionsData?.passed_sessions || 0;
    }

    setTotals(next);
    setfetchingData(false);
  };

  useEffect(() => {
    if (user.id) {
      fetchDashboardData();
    }
  }, [user.id]);

  const firstName = (user.name || "").trim().split(/\s+/)[0];

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {user.id ? (
          <h1 className="text-[28px] font-bold tracking-[-0.02em]">
            Welcome back{firstName ? `, ${firstName}` : ""}
          </h1>
        ) : (
          <Skeleton className="h-9 w-64" />
        )}

        <Link href="/create-interview" className="btn">
          <LuPlus className="text-base" strokeWidth={2.4} />
          New interview
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          loading={fetchingData}
          title="Interviews"
          value={String(totals.total)}
          caption="All time"
        />
        <DashboardCard
          loading={fetchingData}
          title="Active"
          value={String(totals.active)}
          caption="Accepting candidates"
          accent
        />
        <DashboardCard
          loading={fetchingData}
          title="Closed"
          value={String(totals.closed)}
          caption="No longer accepting"
        />
        <DashboardCard
          loading={fetchingData}
          title="Candidates screened"
          value={String(totals.screened)}
          caption="Across all interviews"
        />
        <DashboardCard
          loading={fetchingData}
          title="Passed candidates"
          value={String(totals.passed)}
          caption="Across all interviews"
        />
        <DashboardCard
          loading={fetchingData}
          title="Credits available"
          value={String(user.numOfCredits)}
          href="/billing"
          hrefLabel="Buy credits"
        />
      </div>

      <Chart />
    </div>
  );
};

export default Dashboard;
