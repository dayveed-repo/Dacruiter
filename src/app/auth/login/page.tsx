"use client";
import { supabase } from "@/app/config/superbase.config";
import { getDBUser } from "@/app/helpers/user";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { FcGoogle } from "react-icons/fc";
import Spinner from "@/app/components/Spinner";

const Login = () => {
  const [loading, setloading] = useState(false);
  const [error, setError] = useState<String | null>(null);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const router = useRouter();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setloading(true);
    setError(null);
    setSuccess(false);

    const { error, data } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError(error?.message);
    } else {
      if (data?.user?.id) {
        const dbUser = await getDBUser(data?.user?.email || "");

        if (dbUser?.error) {
          setError(dbUser.error);
          toast.error("Failed to login");
          return setloading(false);
        }

        if (dbUser?.user) {
          if (dbUser.user?.id) {
            router.push("/dashboard");
          } else {
            router.push("/auth/profile");
          }
        }
        toast.success("Login successful");
        setSuccess(true);
      } else {
        setError("An error occured while signing in. Please try again");
        console.log(data);
      }
    }
    setloading(false);
  };

  return (
    <form onSubmit={handleSignIn} className="flex flex-col gap-[18px]">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">Log in</h1>
        <p className="mt-1.5 text-sm text-mute">Welcome back.</p>
      </div>

      <button
        type="button"
        className="btn-secondary h-11 w-full"
        disabled={loading}
        onClick={async () => {
          setloading(true);
          setError(null);
          setSuccess(false);
          const { error, data } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${process.env.NEXT_PUBLIC_WEB_URL}/auth/callback`,
            },
          });
          if (error) setError(error.message);
          setloading(false);
        }}
      >
        <FcGoogle className="text-lg" />
        Continue with Google
      </button>

      <div className="flex items-center gap-2.5 text-xs text-mute">
        <span className="h-px flex-1 bg-edge" />
        or
        <span className="h-px flex-1 bg-edge" />
      </div>

      <div>
        <label className="label !mb-1.5" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          className="field"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>

      <div>
        <label className="label !mb-1.5" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          className="field"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
      </div>

      {error && (
        <p role="alert" className="error-text !mt-0">
          {error}
        </p>
      )}

      <button type="submit" className="btn h-11 w-full" disabled={loading}>
        {loading ? (
          <>
            <Spinner /> Logging in…
          </>
        ) : (
          "Log in"
        )}
      </button>

      <p className="text-center text-[13px] text-mute">
        No account?{" "}
        <Link href="/auth/register" className="text-signal hover:underline">
          Register
        </Link>
      </p>
    </form>
  );
};

export default Login;
