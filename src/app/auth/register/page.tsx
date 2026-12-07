"use client";
import { useState } from "react";
import { supabase } from "@/app/config/superbase.config";
import { FcGoogle } from "react-icons/fc";
import { getDBUser } from "@/app/helpers/user";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";
import Spinner from "@/app/components/Spinner";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const { error, data } = await supabase.auth.signUp({ email, password });
    if (error) {
      setError(error.message);
    }

    if (data?.user?.id) {
      const dbUser = await getDBUser(data?.user?.email || "");

      if (dbUser?.error) {
        toast.error("Failed to register user");
        setLoading(false);
        return setError(dbUser.error);
      }

      if (dbUser?.user) {
        if (dbUser.user?.id) {
          router.push("/dashboard");
        } else {
          router.push("/auth/profile");
        }
        toast.success("Registration successful");
        setLoading(false);
      }
      setSuccess(true);
    } else {
      setError("An error occured while sign up. Please try again");
      console.log(data);
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleRegister} className="flex flex-col gap-[18px]">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">Create an account</h1>
        <p className="mt-1.5 text-sm text-mute">You get 5 free credits to start.</p>
      </div>

      <button
        type="button"
        className="btn-secondary h-11 w-full"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          setSuccess(false);
          const { error, data } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${process.env.NEXT_PUBLIC_WEB_URL}/auth/callback`,
            },
          });
          if (error) setError(error.message);
          console.log(data);
          setLoading(false);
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
          autoComplete="new-password"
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
            <Spinner /> Creating account…
          </>
        ) : (
          "Create account"
        )}
      </button>

      <p className="text-center text-[13px] text-mute">
        Have an account?{" "}
        <Link href="/auth/login" className="text-signal hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
