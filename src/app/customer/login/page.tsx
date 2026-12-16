"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, User, Phone, ArrowLeft } from "lucide-react";
import Link from "next/link";

function TornEdgeAuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/#book-slot";

  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    agreeTerms: true,
  });

  const bgImageUrl = "/images/hero.jpg";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        const res = await signIn("credentials", {
          email: formData.email,
          password: formData.password,
          redirect: false,
        });

        if (res?.error) {
          setError("Email හෝ Password වැරදියි.");
          setLoading(false);
          return;
        }

        router.push(callbackUrl);
        router.refresh();
      } else {
        const registerRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            password: formData.password,
          }),
        });

        const data = await registerRes.json();

        if (!registerRes.ok) {
          setError(data.message || "Register වීමේදී දෝෂයක් ඇතිවිය.");
          setLoading(false);
          return;
        }

        const loginRes = await signIn("credentials", {
          email: formData.email,
          password: formData.password,
          redirect: false,
        });

        if (loginRes?.ok) {
          router.push(callbackUrl);
          router.refresh();
        }
      }
    } catch {
      setError("සම්බන්ධතා දෝෂයක්. නැවත උත්සාහ කරන්න.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070D1F] flex items-center justify-center p-4">
      {/* Compact Split Card (max-w-[780px] & min-h-[450px]) */}
      <div className="relative w-full max-w-[780px] min-h-[450px] bg-[#0B132B] rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.75)] border border-[#F59E0B]/20 grid grid-cols-1 md:grid-cols-12">
        
        {/* LEFT SIDE: Compact Form Section */}
        <div className="relative z-20 md:col-span-6 bg-[#0B132B] px-7 py-8 sm:px-9 flex flex-col justify-center">
          <div className="w-full max-w-[290px] mx-auto">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-[#F59E0B] mb-4 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>

            {/* Title */}
            <div className="mb-5">
              <span className="text-[10px] font-bold tracking-[0.2em] text-[#F59E0B] uppercase block">
                THUNDER SHINE STUDIO
              </span>
              <h1 className="text-2xl font-extrabold text-white mt-0.5 tracking-tight">
                {isLogin ? "SIGN IN" : "SIGN UP"}
              </h1>
              <p className="text-gray-400 text-xs mt-1">
                {isLogin
                  ? "Sign in to reserve your detailing bay."
                  : "Create an account to book your slot."}
              </p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/40 text-red-400 text-[11px] p-2.5 rounded-lg mb-3">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {!isLogin && (
                <>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[#F59E0B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full pl-9 pr-3.5 py-2 bg-[#131E3A] border border-[#F59E0B]/25 rounded-full text-xs text-white placeholder-gray-400 focus:outline-none focus:border-[#F59E0B] transition"
                    />
                  </div>

                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[#F59E0B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      placeholder="Phone Number (077...)"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="w-full pl-9 pr-3.5 py-2 bg-[#131E3A] border border-[#F59E0B]/25 rounded-full text-xs text-white placeholder-gray-400 focus:outline-none focus:border-[#F59E0B] transition"
                    />
                  </div>
                </>
              )}

              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#F59E0B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="e-mail"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full pl-9 pr-3.5 py-2 bg-[#131E3A] border border-[#F59E0B]/25 rounded-full text-xs text-white placeholder-gray-400 focus:outline-none focus:border-[#F59E0B] transition"
                />
              </div>

              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-[#F59E0B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full pl-9 pr-3.5 py-2 bg-[#131E3A] border border-[#F59E0B]/25 rounded-full text-xs text-white placeholder-gray-400 focus:outline-none focus:border-[#F59E0B] transition"
                />
              </div>

              {!isLogin && (
                <label className="flex items-center gap-2 text-[11px] text-gray-400 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    required
                    checked={formData.agreeTerms}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        agreeTerms: e.target.checked,
                      })
                    }
                    className="accent-[#F59E0B] rounded"
                  />
                  <span>
                    I agree to the{" "}
                    <span className="text-[#F59E0B] underline">
                      terms of service
                    </span>
                  </span>
                </label>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-7 py-2.5 !bg-[#F59E0B] hover:!bg-[#d98a08] !text-[#0B132B] font-extrabold text-xs rounded-full uppercase tracking-wider shadow-md shadow-[#F59E0B]/20 transition disabled:opacity-50"
                >
                  <span className="bg-transparent">
                    {loading
                      ? "Please wait..."
                      : isLogin
                      ? "SIGN IN"
                      : "SIGN UP"}
                  </span>
                </button>
              </div>
            </form>

            {/* Toggle Link */}
            <div className="mt-5 text-[11px] text-gray-400">
              {isLogin ? (
                <p>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(false);
                      setError("");
                    }}
                    className="text-[#F59E0B] font-semibold hover:underline !bg-transparent"
                  >
                    Create Account
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(true);
                      setError("");
                    }}
                    className="text-[#F59E0B] font-semibold hover:underline !bg-transparent"
                  >
                    Sign In
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* TORN PAPER SVG EDGE (සියුම් ඉරුණු දාරය) */}
          <svg
            viewBox="0 0 40 500"
            preserveAspectRatio="none"
            className="hidden md:block absolute top-0 -right-[28px] h-full w-[30px] text-[#0B132B] fill-current pointer-events-none z-30"
          >
            <path d="M0,0 L12,0 L19,14 L9,28 L22,44 L13,62 L26,78 L15,96 L28,116 L14,135 L24,154 L11,172 L30,192 L17,212 L27,232 L10,250 L25,270 L14,290 L31,310 L16,330 L26,350 L12,370 L28,390 L15,410 L23,430 L11,450 L21,470 L12,500 L0,500 Z" />
          </svg>
        </div>

        {/* RIGHT SIDE: Car Detailing Image & Branding */}
        <div
          className="relative hidden md:flex md:col-span-6 bg-cover bg-center items-end p-7"
          style={{ backgroundImage: `url('${bgImageUrl}')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B] via-[#0B132B]/30 to-transparent" />

          <div className="relative z-10 text-right w-full">
            <h2 className="text-xl font-extrabold text-white tracking-wide uppercase drop-shadow-md">
              PRECISION <span className="text-[#F59E0B]">DETAILING</span>
            </h2>
            <p className="text-gray-200 text-[11px] tracking-widest uppercase mt-0.5">
              INSTANT BAY RESERVATION
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#070D1F]" />}>
      <TornEdgeAuthContent />
    </Suspense>
  );
}