"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { api } from "../../../lib/api";

export default function VerifyEmailPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [isVerifying, setIsVerifying] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setMessage("Invalid verification link");
      setIsVerifying(false);
      return;
    }

    const verify = async () => {
      try {
        await api.post("/auth/verify-email", { token });
        setMessage("Email successfully verified! Redirecting to login...");
        toast.success("Email verified successfully");
        setTimeout(() => router.push("/login"), 3000);
      } catch (e: any) {
        const msg = e?.response?.data?.error?.message ?? "Verification failed";
        setMessage(msg);
        toast.error(msg);
      } finally {
        setIsVerifying(false);
      }
    };

    verify();
  }, [params, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="max-w-md rounded-lg bg-white p-8 shadow-sm">
        <h1 className="mb-4 text-2xl font-bold">Email Verification</h1>
        {isVerifying ? (
          <p className="text-slate-600">Verifying your email...</p>
        ) : (
          <p className="text-slate-600">{message}</p>
        )}
      </div>
    </div>
  );
}
