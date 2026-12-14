"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Car,
  Plus,
  Trash2,
  Camera,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Send,
  Wrench,
  CalendarClock,
  X,
  RefreshCw,
} from "lucide-react";

interface ServiceOption {
  _id: string;
  title: string;
  price: number;
}

interface SelectedService {
  name: string;
  price: number;
  isCustom: boolean;
}

interface ActiveJobCard {
  _id: string;
  jobNumber: string;
  status: string;
  customer: { name: string; phone: string; creditBalance: number };
  vehicle: { plateNumber: string; vehicleModel: string; vehicleType?: string };
  services: SelectedService[];
  beforePhotos: string[];
}

interface ScheduledAppointment {
  _id: string;
  customerName: string;
  phone: string;
  plateNumber: string;
  vehicleModel: string;
  serviceName: string;
  preferredDate: string;
  preferredTime: string;
  status: string;
}

export default function FloorTabletPage() {
  const [availableServices, setAvailableServices] = useState<ServiceOption[]>([]);
  const [activeJobs, setActiveJobs] = useState<ActiveJobCard[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<ScheduledAppointment[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Vehicle & Customer Form States
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleType, setVehicleType] = useState<"SEDAN" | "SUV" | "HATCHBACK" | "VAN" | "OTHER">("SEDAN");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [existingCredit, setExistingCredit] = useState(0);
  const [searchingPlate, setSearchingPlate] = useState(false);

  // Service & Custom Add-On States
  const [selectedServices, setSelectedServices] = useState<SelectedService[]>([]);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");

  // Photo & Notes States
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [notes, setNotes] = useState("");

  // Submission & Feedback States
  const [submitting, setSubmitting] = useState(false);
  const [updatingJobId, setUpdatingJobId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchFloorData = useCallback(async () => {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const [srvRes, jobsRes, apptRes] = await Promise.all([
        fetch("/api/services"),
        fetch("/api/job-cards"),
        fetch(`/api/appointments?date=${todayStr}`),
      ]);

      const srvData = await srvRes.json();
      const jobsData = await jobsRes.json();
      const apptData = await apptRes.json();

      if (srvData.services) setAvailableServices(srvData.services);
      if (jobsData.jobCards) setActiveJobs(jobsData.jobCards);
      if (apptData.appointments) {
        setTodayAppointments(
          apptData.appointments.filter((a: ScheduledAppointment) => a.status === "SCHEDULED")
        );
      }
    } catch (err) {
      console.error("Failed to fetch floor operations data:", err);
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchFloorData();
    })();
    return () => {
      active = false;
    };
  }, [fetchFloorData]);

  // Auto-fill from Today's Scheduled Appointment
  const handleLoadAppointment = (appt: ScheduledAppointment) => {
    setPlateNumber(appt.plateNumber);
    setVehicleModel(appt.vehicleModel);
    setCustomerName(appt.customerName);
    setPhone(appt.phone);

    const matchedService = availableServices.find(
      (s) => s.title.toLowerCase() === appt.serviceName.toLowerCase()
    );
    if (matchedService) {
      setSelectedServices([{ name: matchedService.title, price: matchedService.price, isCustom: false }]);
    }

    setFeedback({
      type: "success",
      text: `Loaded appointment for ${appt.plateNumber} (${appt.preferredTime}). Inspect vehicle and open Job Card.`,
    });
  };

  // Quick Plate Lookup
  const handlePlateLookup = async () => {
    if (!plateNumber.trim()) return;
    setSearchingPlate(true);
    setExistingCredit(0);
    setFeedback(null);

    try {
      const res = await fetch(`/api/job-cards?plate=${encodeURIComponent(plateNumber.trim())}`);
      const data = await res.json();

      if (data.found && data.vehicle) {
        setVehicleModel(data.vehicle.vehicleModel || "");
        if (data.vehicle.vehicleType) setVehicleType(data.vehicle.vehicleType);
        if (data.vehicle.customer) {
          setCustomerName(data.vehicle.customer.name || "");
          setPhone(data.vehicle.customer.phone || "");
          setExistingCredit(data.vehicle.customer.creditBalance || 0);
        }
        setFeedback({
          type: "success",
          text: `Returning customer loaded: ${data.vehicle.customer?.name} (${data.vehicle.vehicleModel})`,
        });
      } else {
        setFeedback({
          type: "success",
          text: "New vehicle plate — enter owner details below to register in CRM.",
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Unable to search vehicle plate. Check connection." });
    } finally {
      setSearchingPlate(false);
    }
  };

  // Toggle Predefined Service
  const toggleService = (srv: ServiceOption) => {
    const exists = selectedServices.some((s) => s.name === srv.title && !s.isCustom);
    if (exists) {
      setSelectedServices(selectedServices.filter((s) => !(s.name === srv.title && !s.isCustom)));
    } else {
      setSelectedServices([
        ...selectedServices,
        { name: srv.title, price: srv.price, isCustom: false },
      ]);
    }
  };

  // Add Custom Line Item
  const handleAddCustomItem = () => {
    const numericPrice = Number(customPrice);
    if (!customName.trim() || isNaN(numericPrice) || numericPrice < 0) return;

    setSelectedServices([
      ...selectedServices,
      { name: customName.trim(), price: numericPrice, isCustom: true },
    ]);
    setCustomName("");
    setCustomPrice("");
  };

  // Upload Before-Service Photo to Cloudinary
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Photo upload failed" });
      } else {
        setBeforePhotos((prev) => [...prev, data.url]);
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while uploading image to Cloudinary." });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const removePhoto = (indexToRemove: number) => {
    setBeforePhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Submit New Job Card
  const handleCreateJobCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0) {
      setFeedback({ type: "error", text: "Please select at least one service before opening a Job Card." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/job-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          plateNumber,
          vehicleModel,
          vehicleType,
          services: selectedServices,
          beforePhotos,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to create job card" });
      } else {
        setFeedback({
          type: "success",
          text: `${data.jobCard.jobNumber} opened for ${plateNumber.toUpperCase()} and synced to active bays!`,
        });
        setPlateNumber("");
        setVehicleModel("");
        setVehicleType("SEDAN");
        setCustomerName("");
        setPhone("");
        setExistingCredit(0);
        setSelectedServices([]);
        setBeforePhotos([]);
        setNotes("");
        fetchFloorData();
      }
    } catch {
      setFeedback({ type: "error", text: "Network error creating job card." });
    } finally {
      setSubmitting(false);
    }
  };

  // Push Completed Bay Job to Cashier POS
  const handleSendToCashier = async (jobId: string) => {
    setUpdatingJobId(jobId);
    try {
      const res = await fetch("/api/job-cards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: jobId, status: "READY_FOR_BILLING" }),
      });
      if (res.ok) {
        await fetchFloorData();
      }
    } catch (err) {
      console.error("Failed to send job card to cashier:", err);
    } finally {
      setUpdatingJobId(null);
    }
  };

  const totalEstimate = selectedServices.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
            Floor Advisor Tablet
          </span>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
            Vehicle Check-In & Digital Job Card
          </h1>
        </div>

        <button
          type="button"
          onClick={fetchFloorData}
          className="inline-flex items-center gap-2 bg-[#131B2E] hover:bg-slate-800 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
          Sync Bays
        </button>
      </div>

      {/* Today's Scheduled Appointments Strip */}
      {todayAppointments.length > 0 && (
        <div className="bg-[#131B2E] border border-amber-500/30 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500 uppercase mb-3">
            <CalendarClock className="w-4 h-4" />
            <span>Today&apos;s Scheduled Appointments ({todayAppointments.length})</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {todayAppointments.map((appt) => (
              <div
                key={appt._id}
                className="min-w-[240px] bg-[#0B111E] border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-white">{appt.plateNumber}</p>
                  <p className="text-[11px] text-slate-400">
                    {appt.serviceName} • {appt.preferredTime}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleLoadAppointment(appt)}
                  className="bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  Load
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Alert */}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Job Card Creator (7 cols) */}
        <form
          onSubmit={handleCreateJobCard}
          className="lg:col-span-7 bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl"
        >
          {/* 1. Quick Vehicle Plate Search */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
              1. Vehicle Plate Number Lookup
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Car className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  placeholder="WP CAA-1234"
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl py-3.5 pl-10 pr-4 text-sm font-semibold text-white uppercase outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handlePlateLookup}
                disabled={searchingPlate}
                className="bg-slate-800 hover:bg-slate-700 text-white px-5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
              >
                {searchingPlate ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4 text-amber-500" />
                )}
                Search
              </button>
            </div>

            {existingCredit > 0 && (
              <div className="mt-2.5 px-3.5 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-400">
                Alert: Customer has an outstanding credit balance of Rs.{" "}
                {existingCredit.toLocaleString("en-LK")}
              </div>
            )}
          </div>

          {/* Customer & Vehicle Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Vehicle Make & Model
              </label>
              <input
                type="text"
                required
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="Toyota Premio / Honda Vezel"
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Body Category
              </label>
              <select
                value={vehicleType}
                onChange={(e) =>
                  setVehicleType(e.target.value as "SEDAN" | "SUV" | "HATCHBACK" | "VAN" | "OTHER")
                }
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none"
              >
                <option value="SEDAN">Sedan</option>
                <option value="SUV">SUV / Jeep</option>
                <option value="HATCHBACK">Hatchback / Kei</option>
                <option value="VAN">Van / Dual-Purpose</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Owner Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Kasun Perera"
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0771234567"
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none"
              />
            </div>
          </div>

          {/* 2. Touch-Friendly Service Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
              2. Tap to Select Predefined Services
            </label>
            {loadingInitial ? (
              <div className="py-6 text-xs text-slate-400 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                Loading service packages...
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {availableServices.map((srv) => {
                  const isSelected = selectedServices.some(
                    (s) => s.name === srv.title && !s.isCustom
                  );
                  return (
                    <button
                      key={srv._id}
                      type="button"
                      onClick={() => toggleService(srv)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.99] ${
                        isSelected
                          ? "bg-amber-500/15 border-amber-500 text-white shadow-md shadow-amber-500/5"
                          : "bg-[#0B111E] border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold">{srv.title}</p>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />}
                      </div>
                      <p className="text-xs text-amber-500 font-semibold mt-1">
                        Rs. {srv.price.toLocaleString("en-LK")}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Manual Custom Line Items */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
              Manual Custom Add-On (Optional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Headlight Restoration / Tar Removal"
                className="flex-1 bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none"
              />
              <input
                type="number"
                min="0"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="LKR Price"
                className="w-full sm:w-32 bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-3 text-sm text-white outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomItem}
                className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-500" />
                Add Item
              </button>
            </div>

            {selectedServices.filter((s) => s.isCustom).length > 0 && (
              <div className="mt-3 space-y-2">
                {selectedServices
                  .filter((s) => s.isCustom)
                  .map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[#0B111E] border border-slate-800/80 px-3.5 py-2.5 rounded-xl text-xs"
                    >
                      <span className="font-medium text-slate-200">{item.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-amber-500 font-bold">
                          Rs. {item.price.toLocaleString("en-LK")}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedServices(selectedServices.filter((s) => s !== item))
                          }
                          className="text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* 3. Cloudinary Before-Service Photos */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
              3. Vehicle Condition Photos (Before Service)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 bg-[#0B111E] hover:bg-slate-900 border border-dashed border-slate-700 hover:border-amber-500 px-4 py-3.5 rounded-xl text-xs font-bold text-slate-200 cursor-pointer transition-colors">
                {uploadingPhoto ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                    Uploading Photo...
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4 text-amber-500" />
                    Capture / Attach Photo
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              {beforePhotos.map((url, idx) => (
                <div
                  key={idx}
                  className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-700 group"
                >
                  <img src={url} alt={`Condition ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    className="absolute top-1 right-1 bg-slate-950/80 text-red-400 p-1 rounded-full cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Floor Advisor Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">
              Advisor Inspection Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Deep scratch on rear bumper, customer valuables removed"
              className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          {/* Estimate & Submit */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Job Card Total</p>
              <p className="text-2xl font-extrabold text-amber-500">
                Rs. {totalEstimate.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-bold px-7 py-4 rounded-xl text-sm flex items-center gap-2 cursor-pointer transition-all shadow-lg shadow-amber-500/10"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wrench className="w-4 h-4" />
              )}
              Open Active Job Card
            </button>
          </div>
        </form>

        {/* Right Column: Live Active Bays Queue (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              Active Detailing Bays ({activeJobs.length})
            </h2>
            <span className="text-[11px] text-slate-400">Real-Time POS Sync</span>
          </div>

          {activeJobs.length === 0 ? (
            <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500">
              No active vehicles on the floor. Use the tablet check-in form to open a new job card.
            </div>
          ) : (
            activeJobs.map((job) => {
              const jobTotal = job.services.reduce((sum, s) => sum + s.price, 0);
              return (
                <div
                  key={job._id}
                  className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-500">{job.jobNumber}</span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        job.status === "READY_FOR_BILLING"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-sky-500/15 text-sky-400"
                      }`}
                    >
                      {job.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div>
                    <p className="text-base font-bold text-white">
                      {job.vehicle?.plateNumber} • {job.vehicle?.vehicleModel}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {job.customer?.name} ({job.customer?.phone})
                    </p>
                  </div>

                  {job.beforePhotos?.length > 0 && (
                    <div className="flex gap-2 pt-1">
                      {job.beforePhotos.map((photo, idx) => (
                        <img
                          key={idx}
                          src={photo}
                          alt="Before"
                          className="w-12 h-12 rounded-lg object-cover border border-slate-700"
                        />
                      ))}
                    </div>
                  )}

                  <div className="text-xs text-slate-300 space-y-1.5 pt-2.5 border-t border-slate-800/80">
                    {job.services.map((s, i) => (
                      <div key={i} className="flex justify-between">
                        <span>{s.name}</span>
                        <span className="font-medium">Rs. {s.price.toLocaleString("en-LK")}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-white">
                      Rs. {jobTotal.toLocaleString("en-LK")}
                    </span>

                    {job.status !== "READY_FOR_BILLING" ? (
                      <button
                        type="button"
                        disabled={updatingJobId === job._id}
                        onClick={() => handleSendToCashier(job._id)}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {updatingJobId === job._id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Send to Cashier POS
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-400">
                        Queued at Cashier Counter
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}