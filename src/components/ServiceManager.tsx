"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  ImagePlus,
  X,
  Loader2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";

interface ServiceItem {
  _id: string;
  code?: string;
  title: string;
  description: string;
  price: number;
  durationMinutes?: number;
  images: string[];
  isActive: boolean;
}

export default function ServiceManager() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Form State
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Exterior Detailing");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Edit Modal State
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("60");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editActive, setEditActive] = useState(true);
  const [editUploading, setEditUploading] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/services?all=true");
      const data = await res.json();
      if (res.ok) {
        setServices(data.services || []);
      }
    } catch (err) {
      console.error("Failed to fetch services:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadServices();
    })();
    return () => {
      active = false;
    };
  }, [loadServices]);

  const uploadFiles = async (files: FileList | null, target: "create" | "edit") => {
    if (!files || files.length === 0) return;

    if (target === "create") setUploading(true);
    else setEditUploading(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Image upload failed (${res.status})`);
        }
        if (!data.url) throw new Error("Upload succeeded but no image URL was returned.");
        uploadedUrls.push(data.url);
      }

      if (target === "create") {
        setImages((prev) => [...prev, ...uploadedUrls]);
      } else {
        setEditImages((prev) => [...prev, ...uploadedUrls]);
      }
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Image upload failed.",
      });
    } finally {
      if (target === "create") setUploading(false);
      else setEditUploading(false);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          price: Number(price),
          durationMinutes: Number(durationMinutes),
          images,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to create service" });
      } else {
        setFeedback({ type: "success", text: data.message || "New detailing service added!" });
        setTitle("");
        setDescription("");
        setPrice("");
        setDurationMinutes("60");
        setImages([]);
        await loadServices();
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while saving service." });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (srv: ServiceItem) => {
    setEditingService(srv);
    setEditTitle(srv.title || "");
    setEditDescription(srv.description || "");
    setEditPrice(String(srv.price));
    setEditDuration(String(srv.durationMinutes || 60));
    setEditImages(srv.images || []);
    setEditActive(srv.isActive);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;

    setSavingEdit(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/services/${editingService._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          price: Number(editPrice),
          durationMinutes: Number(editDuration),
          images: editImages,
          isActive: editActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to update service" });
      } else {
        setFeedback({ type: "success", text: `"${editTitle}" updated successfully!` });
        setEditingService(null);
        await loadServices();
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while updating service." });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteService = async (srv: ServiceItem) => {
    if (!confirm(`Delete "${srv.title}" permanently?`)) return;

    try {
      const res = await fetch(`/api/services/${srv._id}`, { method: "DELETE" });
      if (res.ok) {
        setFeedback({ type: "success", text: `"${srv.title}" removed.` });
        await loadServices();
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to delete service." });
    }
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-2.5 text-xs font-medium ${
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

      {/* Add New Service Card */}
      <form
        onSubmit={handleCreateService}
        className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl"
      >
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-amber-500" />
          Add New Detailing Package
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Service Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 9H Ceramic Coating"
              className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            >
              <option value="Exterior Detailing">Exterior Detailing</option>
              <option value="Interior Care">Interior Care</option>
              <option value="Wash & Quick Care">Wash &amp; Quick Care</option>
              <option value="Paint Protection">Paint Protection</option>
              <option value="Glass & Trim">Glass &amp; Trim</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Price (LKR)</label>
            <input
              type="number"
              required
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 45000"
              className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Duration (Minutes)</label>
            <input
              type="number"
              required
              min={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="60"
              className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">Package Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe included steps (e.g. snow foam wash, clay bar decontamination, dual-stage polish)..."
            className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
          />
        </div>

        {/* Multi-Image Upload */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 block">
            Service Gallery Photos
          </label>
          <div className="flex flex-wrap items-center gap-3">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-700"
              >
                <img src={url} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-1 right-1 bg-slate-950/80 text-white p-0.5 rounded-full hover:bg-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            <label className="w-20 h-20 rounded-xl border border-dashed border-slate-700 hover:border-amber-500 flex flex-col items-center justify-center gap-1 text-[10px] text-slate-400 hover:text-amber-400 cursor-pointer transition-colors">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
              ) : (
                <>
                  <ImagePlus className="w-5 h-5" />
                  <span>Add Photos</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={(e) => uploadFiles(e.target.files, "create")}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || uploading}
          className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-extrabold px-6 py-2.5 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Save Service Package
        </button>
      </form>

      {/* Existing Services List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-white">
          Configured Packages ({services.length})
        </h2>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
            Loading services...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((srv) => (
              <div
                key={srv._id}
                className="bg-[#131B2E] border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-40 bg-[#0B111E] relative overflow-hidden">
                    <img
                      src={srv.images?.[0] || "/images/hero.png"}
                      alt={srv.title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 left-3 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        srv.isActive
                          ? "bg-emerald-500/90 text-slate-950"
                          : "bg-slate-800/90 text-slate-300"
                      }`}
                    >
                      {srv.isActive ? "ACTIVE" : "HIDDEN"}
                    </span>
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-white">{srv.title}</h3>
                      <span className="text-sm font-extrabold text-amber-500 shrink-0">
                        LKR {srv.price.toLocaleString()}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2">
                      {srv.description || "No description provided."}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>{srv.durationMinutes || 60} mins</span>
                      {srv.images?.length > 1 && (
                        <span className="ml-2 text-slate-500">
                          • {srv.images.length} photos
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons: Edit & Delete */}
                <div className="px-5 py-3.5 border-t border-slate-800/80 bg-[#0E1525] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(srv)}
                    className="flex-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 font-bold py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Service
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteService(srv)}
                    className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer transition-colors"
                    title="Delete Service"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Service Modal */}
      {editingService && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-[#131B2E] border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-amber-500" />
                Edit Detailing Package
              </h3>
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Service Title</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Price (LKR)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Duration (Mins)</label>
                <input
                  type="number"
                  required
                  min={5}
                  value={editDuration}
                  onChange={(e) => setEditDuration(e.target.value)}
                  className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Description</label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full bg-[#0B111E] border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
              />
            </div>

            {/* Visibility Toggle */}
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
                className="rounded border-slate-700 bg-[#0B111E] text-amber-500 focus:ring-amber-500"
              />
              <span>Visible on public website &amp; booking form</span>
            </label>

            {/* Manage Existing & New Photos */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">
                Package Photos ({editImages.length})
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {editImages.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700"
                  >
                    <img src={url} alt="Service" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 bg-slate-950/85 text-white p-0.5 rounded-full hover:bg-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                <label className="w-16 h-16 rounded-xl border border-dashed border-slate-700 hover:border-amber-500 flex flex-col items-center justify-center gap-1 text-[10px] text-slate-400 hover:text-amber-400 cursor-pointer">
                  {editUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                  ) : (
                    <>
                      <ImagePlus className="w-4 h-4" />
                      <span>Upload</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={editUploading}
                    onChange={(e) => uploadFiles(e.target.files, "edit")}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={savingEdit || editUploading}
                className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {savingEdit ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}