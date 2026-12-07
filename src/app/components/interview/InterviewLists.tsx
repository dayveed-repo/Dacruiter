"use client";
import { supabase } from "@/app/config/superbase.config";
import { escapeForILike } from "@/app/helpers/general";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { LuPlus, LuSearch, LuChevronDown } from "react-icons/lu";
import InterviewCard, { InterviewCardSkeleton } from "./InterviewCard";

const PAGE_SIZE = 12;

const InterviewLists = ({
  heading = "My interviews",
  showStatusFilter,
  allowViewInterview,
  userSupabaseId,
  userbased,
}: {
  heading?: string;
  showStatusFilter: boolean;
  allowViewInterview: boolean;
  userSupabaseId?: string;
  userbased?: boolean;
}) => {
  const [filterData, setfilterData] = useState({
    startDate: "",
    endDate: "",
    title: "",
    status: "active",
  });
  // Title is debounced so we don't query on every keystroke.
  const [debouncedTitle, setDebouncedTitle] = useState("");
  const [interviews, setInterviews] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTitle(filterData.title), 300);
    return () => clearTimeout(t);
  }, [filterData.title]);

  const fetchInterviews = async (loadMore = false) => {
    if (userbased && !userSupabaseId) return;

    const myRequest = ++requestId.current;
    loadMore ? setLoadingMore(true) : setLoading(true);

    const offset = loadMore ? interviews.length : 0;

    let query = supabase
      .from("interviews")
      .select(
        "id,title,description,duration,interviewId,numberOfQuestions,createdAt,status,userSupabaseId,interviewSessions!left(id)",
        { count: "exact" }
      );

    if (userSupabaseId) {
      query = query.eq("userSupabaseId", userSupabaseId);
    }
    if (filterData.status) {
      query = query.eq("status", filterData.status);
    }
    if (debouncedTitle) {
      query = query.ilike("title", `%${escapeForILike(debouncedTitle)}%`);
    }
    if (filterData.startDate) {
      query = query.gte("createdAt", filterData.startDate);
    }
    if (filterData.endDate) {
      // Include the whole end day.
      query = query.lte("createdAt", `${filterData.endDate}T23:59:59.999`);
    }

    query = query.order("createdAt", { ascending: false }).range(offset, offset + PAGE_SIZE - 1);

    const { data, count, error } = await query;

    // A newer request started while this one was in flight.
    if (myRequest !== requestId.current) return;

    if (!error && data) {
      setInterviews((prev) => (loadMore ? [...prev, ...data] : data));
      setTotal(count || 0);
    } else {
      console.error("Error fetching interviews:", error);
    }

    setLoading(false);
    setLoadingMore(false);
  };

  useEffect(() => {
    fetchInterviews(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedTitle, filterData.status, filterData.startDate, filterData.endDate, userSupabaseId]);

  const hasMore = interviews.length < total;

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-[22px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">{heading}</h1>
        {allowViewInterview && (
          <Link href="/create-interview" className="btn">
            <LuPlus className="text-base" strokeWidth={2.4} />
            New interview
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[240px] flex-1 basis-[280px]">
          <LuSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-mute" />
          <input
            type="search"
            aria-label="Search by title"
            placeholder="Search by title"
            value={filterData.title}
            onChange={(e) => setfilterData({ ...filterData, title: e.target.value })}
            className="field !h-[38px] !pl-9"
          />
        </div>

        {showStatusFilter && (
          <div className="relative">
            <select
              aria-label="Status"
              className="field !h-[38px] w-[150px] cursor-pointer appearance-none !pr-8"
              value={filterData.status}
              onChange={(e) => setfilterData({ ...filterData, status: e.target.value })}
            >
              <option value="">Status: All</option>
              <option value="active">Status: Active</option>
              <option value="closed">Status: Closed</option>
            </select>
            <LuChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-mute" />
          </div>
        )}

        <input
          type="date"
          aria-label="Start date"
          title="Start date"
          value={filterData.startDate}
          max={filterData.endDate || undefined}
          onChange={(e) => setfilterData({ ...filterData, startDate: e.target.value })}
          className="field num !h-[38px] w-[150px] text-[13px]"
        />
        <input
          type="date"
          aria-label="End date"
          title="End date"
          value={filterData.endDate}
          min={filterData.startDate || undefined}
          onChange={(e) => setfilterData({ ...filterData, endDate: e.target.value })}
          className="field num !h-[38px] w-[150px] text-[13px]"
        />
      </div>

      {!loading && (
        <p className="num -mt-2 text-xs text-mute" aria-live="polite">
          {total} {total === 1 ? "interview" : "interviews"}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <InterviewCardSkeleton key={i} />)
          : interviews.map((interview) => (
              <InterviewCard
                key={interview.id}
                status={interview.status}
                createdAt={interview.createdAt}
                title={interview.title}
                description={interview.description}
                allowViewDetails={allowViewInterview}
                duration={interview.duration}
                interviewId={interview.interviewId}
                numberOfQuestions={interview.numberOfQuestions}
                numberOfCandidates={interview?.interviewSessions?.length}
              />
            ))}
      </div>

      {!loading && !interviews.length && (
        <div className="panel-dashed flex flex-col gap-1.5 p-[18px]">
          <p className="text-sm font-semibold">No interviews match</p>
          <p className="text-[13px] text-mute">Clear the search or change the status filter.</p>
        </div>
      )}

      {!loading && hasMore && (
        <div className="flex justify-center">
          <button
            onClick={() => fetchInterviews(true)}
            disabled={loadingMore}
            className="btn-secondary"
          >
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
};

export default InterviewLists;
