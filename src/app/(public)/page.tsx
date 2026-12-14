"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Sparkles,
  Check,
  ArrowRight,
  Calendar,
  Clock,
  Car,
  Phone,
  User,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
} from "lucide-react";

interface ServiceItem {
  _id: string;
  code: string;
  title: string;
  price: number;
  description: string;
  features: string[];
}

export default function PublicLandingPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);

  const [selectedService, setSelectedService] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("08:30 AM");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function fetchServices() {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        if (data.services && data.services.length > 0) {
          setServices(data.services);
          setSelectedService(data.services[0].title);
        }
      } catch (err) {
        console.error("Failed to fetch live services:", err);
      } finally {
        setLoadingServices(false);
      }
    }
    fetchServices();
  }, []);

  const handleSelectServiceAndScroll = (serviceTitle: string) => {
    setSelectedService(serviceTitle);
    const el = document.getElementById("book-slot");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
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
        setErrorMsg(data.error || "Please check your details and try again.");
      } else {
        setSuccessMsg(
          `Bay reserved for ${plateNumber.toUpperCase()} (${selectedService}) on ${preferredDate} at ${preferredTime}.`
        );
        setCustomerName("");
        setPhone("");
        setPlateNumber("");
        setVehicleModel("");
        setNotes("");
      }
    } catch {
      setErrorMsg("Network error while submitting booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-[#0B111E]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-500" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Thunder Shine</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#home" className="text-amber-500 border-b-2 border-amber-500 pb-1">
              Home
            </a>
            <a href="#services" className="text-slate-300 hover:text-white transition-colors">
              Services
            </a>
            <a href="#book-slot" className="text-slate-300 hover:text-white transition-colors">
              Book Slot
            </a>
            <Link
              href="/login"
              className="text-slate-300 hover:text-amber-400 transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              Staff Portal
            </Link>
          </nav>

          <a
            href="#book-slot"
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all"
          >
            Book Appointment
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-br from-[#0B111E] via-[#11192C] to-[#0B111E]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 md:py-28">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-amber-500 tracking-wide mb-4">
              Colombo Precision Automotive Detailing Studio
            </p>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
              Showroom depth and lasting paint protection for every drive.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed">
              From daily snow-foam maintenance to multi-stage paint correction and 9H ceramic
              coatings, Thunder Shine protects your vehicle against Sri Lanka&apos;s sun, dust, and
              monsoon roads.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#book-slot"
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold px-6 py-3.5 rounded-xl transition-all"
              >
                Book Detailing Appointment
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#services"
                className="inline-flex items-center gap-2 bg-[#151E2E] hover:bg-slate-800 border border-slate-700 text-white font-semibold px-6 py-3.5 rounded-xl transition-all"
              >
                View LKR Rate Card
              </a>
            </div>
          </div>

          <div className="mt-16 pt-10 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-3xl">
            <div>
              <p className="text-3xl font-extrabold text-white">4,800+</p>
              <p className="text-xs text-slate-400 mt-1">Vehicles detailed across Colombo</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-amber-500">9H SiO2</p>
              <p className="text-xs text-slate-400 mt-1">Certified ceramic paint protection</p>
            </div>
            <div>
              <p className="text-3xl font-extrabold text-white">100% LKR</p>
              <p className="text-xs text-slate-400 mt-1">Fixed transparent service rates</p>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Core Detailing Services from MongoDB */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">
              Signature Packages
            </p>
            <h2 className="text-3xl font-bold text-white mt-1">Core Detailing Services</h2>
          </div>
          <a
            href="#book-slot"
            className="text-sm font-semibold text-amber-500 hover:text-amber-400 inline-flex items-center gap-1"
          >
            Reserve a bay online <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        {loadingServices ? (
          <div className="flex items-center justify-center py-16 text-slate-400 gap-2 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
            Loading live LKR rate card...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((service) => (
              <div
                key={service._id}
                className="bg-[#131B2E] border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 sm:p-8 flex flex-col justify-between transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-3">
                    <span className="text-slate-400 font-medium">{service.code}</span>
                    <span className="text-amber-500 font-bold">
                      From Rs. {service.price.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-white">{service.title}</h3>
                  <p className="text-sm text-slate-400 mt-2.5 leading-relaxed">
                    {service.description}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {service.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5 text-xs text-slate-300">
                        <Check className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-5 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Fixed Bay Pricing</span>
                  <button
                    onClick={() => handleSelectServiceAndScroll(service.title)}
                    className="text-xs font-semibold text-amber-500 hover:text-amber-400 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Book this service
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Online Appointment Booking Section */}
      <section id="book-slot" className="border-t border-slate-800/80 bg-[#0E1525] py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">
            <div className="lg:col-span-2 space-y-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                Express Bay Reservation
              </span>
              <h2 className="text-3xl font-bold text-white leading-tight">
                Reserve your bay online in under 60 seconds.
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Skip the morning queue. Book your vehicle plate and preferred slot online and our
                service advisor will prepare your digital job card upon arrival.
              </p>

              <div className="pt-4 space-y-3 text-xs text-slate-300">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>No. 142, High Level Road, Maharagama / Colombo</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Open Daily: 8:00 AM – 6:30 PM</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Hotline: +94 77 123 4567</span>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleBookingSubmit}
              className="lg:col-span-3 bg-[#131B2E] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xl"
            >
              {successMsg && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                  Select Detailing Package
                </label>
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                >
                  {services.map((s) => (
                    <option key={s._id} value={s.title}>
                      {s.title} (From Rs. {s.price.toLocaleString("en-LK")})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Kasun Perera"
                      className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="077 123 4567"
                      className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Vehicle Plate Number
                  </label>
                  <div className="relative">
                    <Car className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={plateNumber}
                      onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                      placeholder="WP CAA-1234"
                      className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl py-3 pl-10 pr-4 text-sm text-white uppercase placeholder-slate-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Vehicle Make & Model
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="Toyota Premio / Honda Vezel"
                    className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Preferred Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl py-3 pl-10 pr-4 text-sm text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                    Time Slot
                  </label>
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
                  >
                    <option value="08:30 AM">08:30 AM (Morning Bay)</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="01:30 PM">01:30 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming Bay Slot...
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4" />
                    Schedule Appointment
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        © 2026 Thunder Shine Automotive Detailing Studio. All rights reserved.
      </footer>
    </div>
  );
}