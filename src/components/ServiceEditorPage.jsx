import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Video
} from 'lucide-react';

export default function ServiceEditorPage({
  mode,
  svcForm,
  setSvcForm,
  categories,
  uploadingField,
  saving,
  onFileUpload,
  onSubmit,
  onCancel
}) {
  const [newStep, setNewStep] = useState('');

  const selectedCat = categories.find((c) => String(c.id) === String(svcForm.category_id));
  const subcategories = selectedCat?.subcategories || [];
  const selectedSub = subcategories.find((s) => String(s.id) === String(svcForm.subcategory_id));

  const inclusionSteps = (svcForm.inclusions || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const orig = Number(svcForm.original_price) || 0;
  const offer = Number(svcForm.price) || 0;
  const discountPct = orig > offer && orig > 0 ? Math.round(((orig - offer) / orig) * 100) : 0;

  function addInclusionStep() {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    const next = [...inclusionSteps, trimmed];
    setSvcForm({ ...svcForm, inclusions: next.join('|') });
    setNewStep('');
  }

  function removeInclusionStep(index) {
    const next = inclusionSteps.filter((_, i) => i !== index);
    setSvcForm({ ...svcForm, inclusions: next.join('|') });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-100 hover:bg-stone-200 text-[#121014] text-xs font-bold transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Services
          </button>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A132B]">
              {mode === 'new' ? 'Create Catalog Entry' : 'Update Catalog Entry'}
            </p>
            <h2 className="text-xl font-bold text-[#121014]">
              {mode === 'new' ? 'Add New Service' : `Edit: ${svcForm.name || 'Service'}`}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-full border border-stone-200 text-xs font-bold text-gray-600 hover:bg-stone-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(uploadingField) || saving}
            className="inline-flex items-center gap-2 bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white text-xs font-bold px-6 py-2.5 rounded-full shadow-sm transition cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving
              ? 'Saving...'
              : mode === 'new'
                ? 'Publish Service'
                : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Detailed Form Sections */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Category & Basic Info */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <h3 className="text-base font-bold text-[#121014] border-b border-stone-100 pb-3">
              1. Category &amp; Basic Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Main Category *</label>
                <select
                  required
                  value={svcForm.category_id}
                  onChange={(e) => {
                    const nextCatId = e.target.value;
                    const nextCat = categories.find((c) => String(c.id) === String(nextCatId));
                    setSvcForm({
                      ...svcForm,
                      category_id: nextCatId,
                      subcategory_id: nextCat?.subcategories?.[0]?.id || ''
                    });
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-[#7A132B]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Subcategory</label>
                <select
                  value={svcForm.subcategory_id || ''}
                  onChange={(e) => setSvcForm({ ...svcForm, subcategory_id: e.target.value })}
                  disabled={subcategories.length === 0}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white disabled:bg-stone-50 focus:outline-none focus:border-[#7A132B]"
                >
                  <option value="">
                    {subcategories.length === 0
                      ? 'No subcategories for this category'
                      : '-- Select Subcategory --'}
                  </option>
                  {subcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Service Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Korean Glass Skin HydraGlo Facial"
                value={svcForm.name}
                onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Detailed Service Description
              </label>
              <textarea
                rows={4}
                placeholder="Describe the treatment benefits, products/brands used, skin/hair suitability, and expected results..."
                value={svcForm.description}
                onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm leading-relaxed focus:outline-none focus:border-[#7A132B]"
              />
            </div>
          </section>

          {/* Section 2: Step-by-Step Inclusions */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <div className="border-b border-stone-100 pb-3">
              <h3 className="text-base font-bold text-[#121014]">
                2. What&apos;s Included (Steps &amp; Deliverables)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Add each step one by one or edit the pipe-separated (`|`) list below.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a step (e.g. Double Cleansing, Ultrasonic Scrub, Hyaluronic Mask)"
                value={newStep}
                onChange={(e) => setNewStep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInclusionStep();
                  }
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
              />
              <button
                type="button"
                onClick={addInclusionStep}
                className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer transition"
              >
                <Plus className="w-4 h-4" /> Add Step
              </button>
            </div>

            {inclusionSteps.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {inclusionSteps.map((step, idx) => (
                  <span
                    key={`${step}-${idx}`}
                    className="inline-flex items-center gap-2 bg-rose-50 text-[#7A132B] border border-rose-200/70 text-xs font-semibold px-3 py-1.5 rounded-full"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#7A132B] text-white text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    {step}
                    <button
                      type="button"
                      onClick={() => removeInclusionStep(idx)}
                      className="text-rose-400 hover:text-red-600 cursor-pointer"
                      title="Remove step"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-gray-500">
                Raw Inclusions (`|` separated)
              </label>
              <input
                type="text"
                placeholder="Cleansing|Steam|Blackhead Removal|Mask"
                value={svcForm.inclusions}
                onChange={(e) => setSvcForm({ ...svcForm, inclusions: e.target.value })}
                className="w-full px-4 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs text-gray-700"
              />
            </div>
          </section>

          {/* Section 3: Pricing, Duration & Mode */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-bold text-[#121014]">
                3. Pricing, Duration &amp; Availability
              </h3>
              {discountPct > 0 && (
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full">
                  {discountPct}% OFF
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Original MRP (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 2499"
                  value={svcForm.original_price}
                  onChange={(e) => setSvcForm({ ...svcForm, original_price: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Offer Price (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 1499"
                  value={svcForm.price}
                  onChange={(e) => setSvcForm({ ...svcForm, price: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Duration (Minutes) *</label>
                <input
                  type="number"
                  required
                  min="5"
                  placeholder="e.g. 60"
                  value={svcForm.duration_mins}
                  onChange={(e) => setSvcForm({ ...svcForm, duration_mins: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Service Mode</label>
                <select
                  value={svcForm.service_mode}
                  onChange={(e) => setSvcForm({ ...svcForm, service_mode: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-[#7A132B]"
                >
                  <option value="both">At Home &amp; Salon Studio</option>
                  <option value="home">At Home Only</option>
                  <option value="salon">Salon Studio Only</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Highlight Badge</label>
                <input
                  type="text"
                  placeholder="e.g. Bestseller, Korean Glow, New"
                  value={svcForm.badge}
                  onChange={(e) => setSvcForm({ ...svcForm, badge: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-gray-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={svcForm.is_package}
                onChange={(e) => setSvcForm({ ...svcForm, is_package: e.target.checked })}
                className="w-4 h-4 accent-[#7A132B]"
              />
              Mark as Value Package / Bridal Combo
            </label>
          </section>

          {/* Section 4: Media (Cloudinary Image & Video) */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <h3 className="text-base font-bold text-[#121014] border-b border-stone-100 pb-3">
              4. Service Image &amp; Video (Cloudinary)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Image Upload */}
              <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#7A132B]" /> Service Image
                  </span>
                  <label className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === 'image' ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => onFileUpload(e, 'image')}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  placeholder="Or paste Image URL"
                  value={svcForm.image}
                  onChange={(e) => setSvcForm({ ...svcForm, image: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                />
                {svcForm.image ? (
                  <img
                    src={svcForm.image}
                    alt="Service Preview"
                    className="h-44 w-full object-cover rounded-xl border border-stone-200"
                  />
                ) : (
                  <div className="h-44 rounded-xl border-2 border-dashed border-stone-200 flex items-center justify-center text-xs text-gray-400">
                    No image selected yet
                  </div>
                )}
              </div>

              {/* Video Upload */}
              <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-[#7A132B]" /> Service Video (Optional)
                  </span>
                  <label className="inline-flex items-center gap-1.5 bg-[#7A132B] hover:bg-[#121014] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
                    <Video className="w-3.5 h-3.5" />
                    {uploadingField === 'video_url' ? 'Uploading...' : 'Upload Video'}
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => onFileUpload(e, 'video_url')}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  placeholder="Or paste Video URL (MP4 / Cloudinary)"
                  value={svcForm.video_url}
                  onChange={(e) => setSvcForm({ ...svcForm, video_url: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                />
                {svcForm.video_url ? (
                  <video
                    src={svcForm.video_url}
                    controls
                    className="h-44 w-full rounded-xl bg-black object-cover"
                  />
                ) : (
                  <div className="h-44 rounded-xl border-2 border-dashed border-stone-200 flex items-center justify-center text-xs text-gray-400">
                    No video uploaded (optional)
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Live Customer Preview */}
        <div className="space-y-5 lg:sticky lg:top-6">
          <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Live Customer Preview
              </span>
              {svcForm.is_package && (
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                  Package
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-rose-100 overflow-hidden bg-[#FBF9F5]">
              <div className="relative h-44 bg-rose-50">
                {svcForm.image ? (
                  <img
                    src={svcForm.image}
                    alt={svcForm.name || 'Preview'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                    Image Preview
                  </div>
                )}
                {svcForm.badge && (
                  <span className="absolute top-3 left-3 bg-[#7A132B] text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                    {svcForm.badge}
                  </span>
                )}
              </div>

              <div className="p-4 space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A132B]">
                  {selectedCat?.name || 'Category'}
                  {selectedSub ? ` • ${selectedSub.name}` : ''}
                </p>

                <h4 className="font-bold text-sm text-[#121014] leading-snug">
                  {svcForm.name || 'Your Service Title'}
                </h4>

                <p className="text-xs text-gray-500 line-clamp-2">
                  {svcForm.description || 'Service description will appear here for customers.'}
                </p>

                <div className="flex items-center gap-3 text-xs text-gray-600 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#7A132B]" />
                    {svcForm.duration_mins || 45} mins
                  </span>
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Tag className="w-3.5 h-3.5 text-[#7A132B]" />
                    {svcForm.service_mode === 'both'
                      ? 'Home & Studio'
                      : svcForm.service_mode === 'home'
                        ? 'At Home'
                        : 'Studio'}
                  </span>
                </div>

                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-lg font-extrabold text-[#121014]">
                    ₹{svcForm.price || 0}
                  </span>
                  {orig > offer && (
                    <span className="text-xs line-through text-gray-400">₹{orig}</span>
                  )}
                  {discountPct > 0 && (
                    <span className="text-[11px] font-bold text-emerald-600">
                      {discountPct}% off
                    </span>
                  )}
                </div>

                {inclusionSteps.length > 0 && (
                  <div className="pt-2 border-t border-rose-100 space-y-1">
                    {inclusionSteps.slice(0, 4).map((step, i) => (
                      <p
                        key={`${step}-${i}`}
                        className="text-[11px] text-gray-600 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">{step}</span>
                      </p>
                    ))}
                    {inclusionSteps.length > 4 && (
                      <p className="text-[10px] font-semibold text-[#7A132B]">
                        +{inclusionSteps.length - 4} more steps
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
