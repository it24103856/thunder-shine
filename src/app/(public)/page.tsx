"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Calendar,
  Clock,
  Phone,
  User,
  Car,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ShieldCheck,
  MapPin,
} from "lucide-react";

interface ServiceItem {
  _id: string;
  code: string;
  title: string;
  price: number;
  description: string;
  features?: string[];
  images?: string[];
}

function ServiceCard({
  service,
  onBook,
}: {
  service: ServiceItem;
  onBook: (title: string) => void;
}) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const photos = service.images && service.images.length > 0 ? service.images : [];

  return (
    <div className="bg-[#131B2E] border border-slate-800/90 hover:border-amber-500/40 rounded-2xl overflow-hidden flex flex-col justify-between transition-all group shadow-xl">
      <div>
        {/* Multi-Photo Gallery (Shows when Admin uploaded 1 or more photos) */}
        {photos.length > 0 && (
          <div className="relative h-56 w-full overflow-hidden bg-[#0B111E] border-b border-slate-800/80">
            <img
              src={photos[activePhotoIdx]}
              alt={`${service.title} ${activePhotoIdx + 1}`}
              className="w-full h-full object-cover transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#131B2E] via-transparent to-transparent opacity-70" />

            {/* Gallery Dots when multiple photos exist */}
            {photos.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/65 backdrop-blur-md px-2.5 py-1 rounded-full">
                {photos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      activePhotoIdx === idx ? "w-5 bg-amber-500" : "w-2 bg-white/50 hover:bg-white"
                    }`}
                    aria-label={`View photo ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-400">{service.code}</span>
            <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-extrabold px-3 py-1 rounded-full">
              From Rs. {service.price.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-amber-400 transition-colors">
              {service.title}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mt-2">{service.description}</p>
          </div>

          {service.features && service.features.length > 0 && (
            <ul className="space-y-2 pt-2">
              {service.features.map((feat, fIdx) => (
                <li key={fIdx} className="flex items-center gap-2.5 text-xs text-slate-300">
                  <span className="text-amber-500 font-bold">✓</span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="px-6 py-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-500 font-medium">Fixed Bay Pricing</span>
        <a
          href="#booking"
          onClick={() => onBook(service.title)}
          className="text-amber-500 hover:text-amber-400 font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          Book this service →
        </a>
      </div>
    </div>
  );
}

export default function PublicLandingPage() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const isCustomer = session?.user?.role === "CUSTOMER";
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);

  // Booking Form State
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [preferredTime, setPreferredTime] = useState("09:00 AM");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;

    // Set today's date on the client after mount to satisfy Next.js 16 prerender rules
    queueMicrotask(() => {
      if (active) {
        const now = new Date();
        setPreferredDate(now.toISOString().slice(0, 10));
        setCurrentYear(now.getFullYear());
      }
    });

    (async () => {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.services)) {
          setServices(data.services);
          if (data.services.length > 0) {
            setSelectedService(data.services[0].title);
          }
        }
      } catch (err) {
        console.error("Failed to fetch detailing services:", err);
      } finally {
        if (active) setLoadingServices(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCustomer) {
      router.push("/customer/login?callbackUrl=%2Fbook");
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plateNumber,
          vehicleModel,
          serviceName: selectedService,
          preferredDate,
          preferredTime,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to book slot." });
      } else {
        setFeedback({
          type: "success",
          text:
            data.message ||
            "Your detailing bay has been reserved! Our floor advisor will welcome you on arrival.",
        });
        setPlateNumber("");
        setVehicleModel("");
        setNotes("");
      }
    } catch {
      setFeedback({ type: "error", text: "Network error submitting booking. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100 flex flex-col">
      {/* Sticky Top Navbar with Logo */}
      <header className="sticky top-0 z-40 bg-[#0B111E]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Brand Logo */}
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

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-300">
            <a href="#" className="text-amber-500">
              Home
            </a>
            <Link href="/about" className="hover:text-white transition-colors">
              About Us
            </Link>
            <a href="#services" className="hover:text-white transition-colors">
              Services
            </a>
            <a href="#booking" className="hover:text-white transition-colors">
              Book Slot
            </a>
            <Link href="/login" className="hover:text-amber-400 transition-colors">
              Staff Portal
            </Link>
          </nav>

          {/* CTA Button */}
          <a
            href="#booking"
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl text-xs shadow-lg shadow-amber-500/15 transition-all"
          >
            Book Appointment
          </a>
        </div>
      </header>

      {/* Brighter Hero Banner with hero.png */}
      <section className="relative min-h-[540px] flex items-center border-b border-slate-800/80 overflow-hidden bg-[#0B111E]">
        <img
          src="/images/hero.jpg"
          alt="Thunder Shine Automotive Detailing Studio"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-85 brightness-110 contrast-105"
        />

        {/* Directional Gradient: Dark on Left for Text Readability, Clear on Right for Car Visibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B111E] via-[#0B111E]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B111E] via-transparent to-[#0B111E]/40" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 w-full">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-500">
              Colombo Precision Automotive Detailing Studio
            </p>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1] drop-shadow-md">
              Showroom depth and lasting paint protection for every drive.
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl drop-shadow">
              From daily snow-foam maintenance to multi-stage paint correction and 9H ceramic
              coatings, Thunder Shine protects your vehicle against Sri Lanka&apos;s sun, dust, and
              monsoon roads.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#booking"
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6 py-3.5 rounded-xl text-sm inline-flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
              >
                Book Detailing Appointment →
              </a>

              <a
                href="#services"
                className="bg-[#131B2E]/90 hover:bg-slate-800 backdrop-blur-md border border-slate-700 text-white font-bold px-6 py-3.5 rounded-xl text-sm transition-all"
              >
                View LKR Rate Card
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Compact About Us Teaser Section */}
      <section className="border-y border-slate-800/80 bg-[#0E1525] py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Side: Story & Highlights */}
          <div className="lg:col-span-7 space-y-5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              About Thunder Shine Studio
            </span>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Colombo’s Precision Detailing Bay for Show-Car Gloss &amp; Lasting Protection.
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed">
              At Thunder Shine, every vehicle goes through a paint-depth diagnostic and a
              scratch-free two-bucket wash protocol before a machine polisher ever touches your
              clear coat. Built for Sri Lanka’s tropical UV, dust, and monsoon conditions.
            </p>

            {/* 3 Quick Trust Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="bg-[#131B2E] border border-slate-800 rounded-xl p-3.5">
                <p className="text-sm font-extrabold text-amber-500">9H Ceramic</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Hydrophobic UV Shield</p>
              </div>
              <div className="bg-[#131B2E] border border-slate-800 rounded-xl p-3.5">
                <p className="text-sm font-extrabold text-white">pH-Neutral Safe</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Zero Clear-Coat Harm</p>
              </div>
              <div className="bg-[#131B2E] border border-slate-800 rounded-xl p-3.5">
                <p className="text-sm font-extrabold text-emerald-400">Live Job Cards</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Transparent LKR Billing</p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-500 hover:text-amber-400 transition-colors"
              >
                Explore Our Full Studio Standards, Map &amp; Contact →
              </Link>
            </div>
          </div>

          {/* Right Side: Visual Studio Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#131B2E] shadow-xl">
              <img
                src="/images/hero.png"
                alt="Thunder Shine Detailing Studio Bay"
                className="w-full h-64 object-cover"
              />
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-white">Colombo 03 Detailing Bay</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Open Daily • 8:30 AM – 6:30 PM
                  </p>
                </div>
                <Link
                  href="/about#contact"
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3.5 py-2 rounded-lg text-xs shrink-0 transition-colors"
                >
                  Ask Advisor
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Detailing Services Section */}
      <section id="services" className="max-w-7xl mx-auto px-6 py-20 w-full space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Live Studio Packages
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-1">Core Detailing Services</h2>
          </div>
          <p className="text-xs text-slate-400 max-w-md">
            Transparent Sri Lankan Rupee (LKR) bay pricing. Select any package below to pre-fill
            your online reservation.
          </p>
        </div>

        {loadingServices ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
            Loading live detailing packages...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                onBook={(title) => setSelectedService(title)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Online Bay Reservation Form */}
      <section id="booking" className="bg-[#0E1525] border-t border-slate-800/80 py-20">
        <div className="max-w-4xl mx-auto px-6 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
              Instant Bay Reservation
            </span>
            <h2 className="text-3xl font-extrabold text-white">Book Your Detailing Slot</h2>
            <p className="text-xs text-slate-400">
              Reserve your bay ahead of time — your details sync straight to our Floor Advisor
              tablet.
            </p>
          </div>

          {feedback && (
            <div
              className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${
                feedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-red-500/10 border-red-500/30 text-red-400"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {sessionStatus === "loading" ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#131B2E] p-8 text-sm text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
              Checking your account...
            </div>
          ) : isCustomer ? (
            <form
              onSubmit={handleBookingSubmit}
              className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5 shadow-2xl"
            >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-500" />
                  Customer Full Name
                </label>
                <input
                  type="text"
                  required
                  readOnly
                  value={session.user.name || ""}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-500" />
                  Mobile Number (For SMS / WhatsApp Receipt)
                </label>
                <input
                  type="tel"
                  required
                  readOnly
                  value={session.user.phone || ""}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-amber-500" />
                  Vehicle Plate Number
                </label>
                <input
                  type="text"
                  required
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. WP CAA-1234"
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white uppercase outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Vehicle Make & Model
                </label>
                <input
                  type="text"
                  required
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="e.g. Honda Vezel / Toyota Premio"
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-slate-300">
                  Select Detailing Package
                </label>
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                >
                  {services.map((srv) => (
                    <option key={srv._id} value={srv.title}>
                      {srv.title} — Rs. {srv.price.toLocaleString("en-LK")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  Preferred Time Slot
                </label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                >
                  <option value="08:30 AM">08:30 AM</option>
                  <option value="10:30 AM">10:30 AM</option>
                  <option value="01:30 PM">01:30 PM</option>
                  <option value="03:30 PM">03:30 PM</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Special Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any specific scratch areas, interior stain notes, or requests..."
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-extrabold py-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Confirming Bay Reservation...
                </>
              ) : (
                "Confirm Detailing Appointment"
              )}
            </button>
            </form>
          ) : (
            <div className="rounded-xl border border-amber-500/25 bg-[#131B2E] px-6 py-8 text-center">
              <p className="text-base font-semibold text-white">Sign in to book an appointment</p>
              <p className="mt-2 text-sm text-slate-400">
                Create a customer account or sign in to reserve a detailing slot.
              </p>
              <Link
                href="/customer/login?callbackUrl=%2Fbook"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
              >
                Sign In or Create Account
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-400">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            <span>
              © {currentYear ? `${currentYear} ` : ""}Thunder Shine Automotive Detailing Studio
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-amber-500" />
            <span>Colombo, Sri Lanka • Open Daily 8:30 AM – 6:30 PM</span>
          </div>
        </div>
      </footer>
    </div>
  );
}