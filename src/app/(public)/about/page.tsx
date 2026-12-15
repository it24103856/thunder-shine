"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Sparkles,
  Award,
  Droplets,
  Clock,
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";

export default function AboutPage() {
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("Ceramic Coating & Paint Protection");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    startTransition(() => {
      setCurrentYear(new Date().getFullYear());
    });
  }, []);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, subject, message }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to submit inquiry." });
      } else {
        setFeedback({ type: "success", text: data.message });
        setName("");
        setPhone("");
        setMessage("");
      }
    } catch {
      setFeedback({ type: "error", text: "Network error. Please call us directly." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100 flex flex-col">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-[#0B111E]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/images/logo.png"
              alt="Thunder Shine Logo"
              className="w-11 h-11 rounded-xl object-cover border border-amber-500/40 shadow-md"
            />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white block leading-none">
                THUNDER <span className="text-amber-500">SHINE</span>
              </span>
              <span className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                Car Detailing Studio
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-300">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/about" className="text-amber-500">
              About Us
            </Link>
            <Link href="/#services" className="hover:text-white transition-colors">
              Services
            </Link>
            <Link href="/#booking" className="hover:text-white transition-colors">
              Book Slot
            </Link>
            <Link href="/login" className="hover:text-amber-400 transition-colors">
              Staff Portal
            </Link>
          </nav>

          <Link
            href="/#booking"
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl text-xs shadow-lg shadow-amber-500/15 transition-all"
          >
            Book Appointment
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 border-b border-slate-800/80 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              About Thunder Shine Studio
            </span>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight">
              Precision Paint Correction &amp; Ceramic Protection Built for Sri Lankan Roads.
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed">
              Founded in Colombo, Thunder Shine combines dust-controlled detailing bays,
              certified paint-depth diagnostics, and pH-neutral chemistry to restore and protect
              daily drivers, luxury sedans, and performance coupes against tropical UV rays,
              coastal salt air, and heavy monsoon grime.
            </p>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="bg-[#131B2E] border border-slate-800 rounded-xl p-4">
                <p className="text-2xl font-extrabold text-amber-500">9H+</p>
                <p className="text-[11px] text-slate-400 mt-1">Ceramic Hardness</p>
              </div>
              <div className="bg-[#131B2E] border border-slate-800 rounded-xl p-4">
                <p className="text-2xl font-extrabold text-white">100%</p>
                <p className="text-[11px] text-slate-400 mt-1">pH-Neutral Safe</p>
              </div>
              <div className="bg-[#131B2E] border border-slate-800 rounded-xl p-4">
                <p className="text-2xl font-extrabold text-emerald-400">Digital</p>
                <p className="text-[11px] text-slate-400 mt-1">Bay Job Tracking</p>
              </div>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
            <img
              src="/images/glass.jpg"
              alt="Thunder Shine Detailing Bay"
              className="w-full h-[380px] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B111E] via-transparent to-transparent opacity-70" />
            <div className="absolute bottom-4 left-4 right-4 bg-[#131B2E]/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-white">Inspection-First Workflow</p>
                <p className="text-[11px] text-slate-400">
                  Every vehicle receives a digital check-in &amp; condition log
                </p>
              </div>
              <ShieldCheck className="w-6 h-6 text-amber-500 shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* Core Standards */}
      <section className="max-w-7xl mx-auto px-6 py-20 w-full space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
            Why Choose Thunder Shine
          </span>
          <h2 className="text-3xl font-extrabold text-white">Our Detailing Standards</h2>
          <p className="text-xs text-slate-400">
            Every vehicle goes through a structured multi-point checklist before bay release.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Droplets,
              title: "Scratch-Free Two-Bucket Protocol",
              desc: "Grit-guarded wash buckets, dedicated wheel-barrel brushes, and plush microfibre drying towels prevent wash-induced swirl marks.",
            },
            {
              icon: Award,
              title: "Certified Paint Correction",
              desc: "Digital clear-coat thickness readings before rotary or dual-action compounding ensure safe, mirror-deep gloss restoration.",
            },
            {
              icon: Clock,
              title: "Transparent Live Job Cards",
              desc: "Real-time floor advisor check-ins, clear LKR package rates, and instant itemized thermal or digital receipts.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-amber-500" />
                </div>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Google Map Location & Contact Form Section */}
      <section id="contact" className="bg-[#0E1525] border-t border-slate-800/80 py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
              Visit Our Studio or Send an Inquiry
            </span>
            <h2 className="text-3xl font-extrabold text-white">Location &amp; Contact</h2>
            <p className="text-xs text-slate-400">
              Drop by our Colombo detailing bay for a free paint-depth inspection or send us a
              question below.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Left Column: Studio Info + Interactive Google Map */}
            <div className="bg-[#131B2E] border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xl">
              <div className="p-6 space-y-4">
                <h3 className="text-lg font-bold text-white">Thunder Shine Colombo Bay</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>No. 245, Galle Road, Colombo 03, Sri Lanka</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>+94 77 123 4567 / +94 11 234 5678</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>care@thundershine.lk</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Mon – Sun: 8:30 AM – 6:30 PM</span>
                  </div>
                </div>
              </div>

              {/* Embedded Google Map */}
              <div className="w-full h-72 border-t border-slate-800">
                <iframe
                  title="Thunder Shine Colombo Studio Map"
                  src="https://www.google.com/maps?q=Colombo+03+Sri+Lanka&output=embed"
                  className="w-full h-full border-0 grayscale contrast-125 invert-[90%] hue-rotate-180"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            {/* Right Column: Direct Contact Form */}
            <form
              onSubmit={handleContactSubmit}
              className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5 shadow-xl flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">Ask a Detailing Advisor</h3>
                  <Link
                    href="/#booking"
                    className="text-xs font-bold text-amber-500 hover:text-amber-400 inline-flex items-center gap-1"
                  >
                    Direct Bay Booking <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {feedback && (
                  <div
                    className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${
                      feedback.type === "success"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                        : "bg-red-500/10 border-red-500/30 text-red-400"
                    }`}
                  >
                    {feedback.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Your Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Nimal Silva"
                      className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 0771234567"
                      className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Inquiry Topic</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                  >
                    <option value="Ceramic Coating & Paint Protection">
                      Ceramic Coating &amp; Paint Protection
                    </option>
                    <option value="Multi-Stage Cut & Polish">Multi-Stage Cut &amp; Polish</option>
                    <option value="Interior Deep Steam Cleaning">
                      Interior Deep Steam Cleaning
                    </option>
                    <option value="Corporate Fleet / Monthly Wash Plan">
                      Corporate Fleet / Monthly Wash Plan
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Your Message</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us your vehicle model and what detailing advice or quote you need..."
                    className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-extrabold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 transition-all cursor-pointer"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending Message...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Inquiry
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-400">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            <span>
              © {currentYear ? `${currentYear} ` : ""}Thunder Shine Automotive Detailing Studio
            </span>
          </div>
          <span>Precision Paint Protection • Colombo</span>
        </div>
      </footer>
    </div>
  );
}