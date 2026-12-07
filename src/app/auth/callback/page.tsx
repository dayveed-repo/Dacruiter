"use client";
import { supabase } from "@/app/config/superbase.config";
import { getDBUser } from "@/app/helpers/user";
import { LuTriangleAlert } from "react-icons/lu";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Skeleton } from "@/app/components/ui/Skeleton";

const Callback = () => {
  const [loading, setloading] = useState(true);
  const [error, seterror] = useState("");
  const router = useRouter();

  const getUser = async () => {
    seterror("");
    setloading(true);
    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error?.message) {
        seterror(error?.message);
      }

      const dbUser = await getDBUser(user?.email || "");

      if (dbUser?.error) {
        seterror(dbUser.error);
      }

      if (dbUser?.user) {
        if (dbUser.user?.id) {
          router.push("/dashboard");
        } else {
          router.push("/auth/profile");
        }
      }
    } catch (error) {
      console.log(error);
      seterror("Failed to retrieve user information.");
    }
  };

  useEffect(() => {
    getUser();
  }, []);

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-bad/12 text-bad">
          <LuTriangleAlert className="text-xl" />
        </span>
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em]">Couldn&apos;t sign you in</h1>
          <p className="mt-1.5 text-sm text-mute">Failed to retrieve user information.</p>
        </div>
        <Link href="/auth/login" className="btn h-11 w-full">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-[-0.02em]">Signing you in</h1>
        <p className="mt-1.5 text-sm text-mute">Processing information…</p>
      </div>
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
};

export default Callback;
