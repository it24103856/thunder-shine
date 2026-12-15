"use client";

import { useState } from "react";
import { Plus, Save, Trash2, Loader2, Sparkles, ImagePlus, X } from "lucide-react";

interface ServiceItem {
  _id: string;
  code: string;
  title: string;
  category?: string;
  description: string;
  price: number;
  images?: string[];
}

interface Props {
  services: ServiceItem[];
  categoryStats: Record<string, { count: number; revenue: number }>;
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export default function ServiceManager({
  services,
  categoryStats,
  onRefresh,
  onNotify,
}: Props) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Exterior Detailing");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [creating, setCreating] = useState(false);

  const [editedPrices, setEditedPrices] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Upload multiple photos to Cloudinary via /api/upload
  const handleSelectPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingPhotos(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (res.ok && data.url) {
          urls.push(data.url);
        } else {
          onNotify("error", data.error || `Failed to upload ${file.name}`);
        }
      }

      if (urls.length > 0) {
        setUploadedImages((prev) => [...prev, ...urls]);
      }
    } catch {
      onNotify("error", "Photo upload failed. Check Cloudinary connection.");
    } finally {
      setUploadingPhotos(false);
      e.target.value = "";
    }
  };

  const handleRemovePreview = (idx: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      const highlights = highlightsText
        .split(",")
        .map((h) => h.trim())
        .filter(Boolean);

      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          price: Number(price),
          highlights,
          images: uploadedImages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        onNotify("error", data.error || "Failed to create service");
      } else {
        onNotify("success", `${data.message} Now live on Public Website & Floor Tablet.`);
        setTitle("");
        setDescription("");
        setPrice("");
        setHighlightsText("");
        setUploadedImages([]);
        setShowAddForm(false);
        await onRefresh();
      }
    } catch {
      onNotify("error", "Network error creating service package.");
    } finally {
      setCreating(false);
    }
  };

  const handleSavePrice = async (id: string, currentPrice: number) => {
    const newPrice = Number(editedPrices[id] ?? currentPrice);
    if (isNaN(newPrice) || newPrice < 0) return;

    setBusyId(id);
    try {
      const res = await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, price: newPrice }),
      });
      if (res.ok) {
        onNotify("success", "Service rate updated across Public Website and Floor Tablet.");
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteService = async (id: string, serviceTitle: string) => {
    if (!confirm(`Remove "${serviceTitle}" from active detailing packages?`)) return;

    setBusyId(id);
    try {
      const res = await fetch(`/api/services?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        onNotify("success", `"${serviceTitle}" deleted.`);
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="text-base font-bold text-white">Detailing Packages & Live Rates</h2>
            <p className="text-xs text-slate-400">
              Create packages with multiple photos, update LKR rates, or remove services
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? "Cancel" : "New Service Package"}
        </button>
      </div>

      {/* Add New Service Form with Multi-Image Upload */}
      {showAddForm && (
        <form
          onSubmit={handleCreateService}
          className="bg-[#0B111E] border border-amber-500/30 rounded-xl p-5 space-y-4"
        >
          <p className="text-xs font-bold text-amber-500 uppercase">Add New Detailing Package</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Package Name (e.g. Ceramic Coating)"
              className="bg-[#131B2E] border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
            />
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (e.g. Paint Protection)"
              className="bg-[#131B2E] border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
            />
            <input
              type="number"
              required
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price in LKR (e.g. 45000)"
              className="bg-[#131B2E] border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description shown on Public Website..."
            className="w-full bg-[#131B2E] border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
          />

          <input
            type="text"
            value={highlightsText}
            onChange={(e) => setHighlightsText(e.target.value)}
            placeholder="Bullet points separated by comma (e.g. 9H hardness, 3-year warranty, Hydrophobic)"
            className="w-full bg-[#131B2E] border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2.5 text-xs text-white outline-none"
          />

          {/* Multi-Image Picker & Preview Grid */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">
                Service Gallery Photos ({uploadedImages.length} attached)
              </label>

              <label className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold px-3.5 py-2 rounded-lg text-xs cursor-pointer transition-colors">
                {uploadingPhotos ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Uploading to Cloud...
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-3.5 h-3.5" />
                    + Add Multiple Photos
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingPhotos}
                  onChange={handleSelectPhotos}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                {uploadedImages.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="relative h-20 rounded-lg overflow-hidden border border-slate-700 group"
                  >
                    <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemovePreview(idx)}
                      className="absolute top-1 right-1 bg-black/75 hover:bg-red-600 text-white p-1 rounded-full cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={creating || uploadingPhotos}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Publish Package
            </button>
          </div>
        </form>
      )}

      {/* Existing Services List */}
      <div className="space-y-2.5">
        {services.map((srv) => {
          const perf = categoryStats[srv.title] || { count: 0, revenue: 0 };
          return (
            <div
              key={srv._id}
              className="p-4 rounded-xl bg-[#0B111E] border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5">
                {srv.images && srv.images.length > 0 ? (
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-700 shrink-0">
                    <img src={srv.images[0]} alt={srv.title} className="w-full h-full object-cover" />
                    {srv.images.length > 1 && (
                      <span className="absolute bottom-0 right-0 bg-black/80 text-[9px] font-bold text-amber-400 px-1.5 py-0.5">
                        +{srv.images.length - 1}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-[#131B2E] border border-slate-800 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
                    No Img
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-500">{srv.code}</span>
                    <p className="text-sm font-bold text-white">{srv.title}</p>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {perf.count} Completed • Earned: Rs. {perf.revenue.toLocaleString("en-LK")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Rs.</span>
                <input
                  type="number"
                  min="0"
                  value={editedPrices[srv._id] ?? srv.price}
                  onChange={(e) =>
                    setEditedPrices((prev) => ({ ...prev, [srv._id]: e.target.value }))
                  }
                  className="w-28 bg-[#131B2E] border border-slate-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                />
                <button
                  type="button"
                  disabled={busyId === srv._id}
                  onClick={() => handleSavePrice(srv._id, srv.price)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  disabled={busyId === srv._id}
                  onClick={() => handleDeleteService(srv._id, srv.title)}
                  className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                  title="Delete Service"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}