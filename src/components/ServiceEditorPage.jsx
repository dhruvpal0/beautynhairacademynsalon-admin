import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Star,
  Tag,
  Trash2
} from 'lucide-react';
import ServiceMediaEditor from './ServiceMediaEditor';
import ServiceRichDetailsEditor, { EMPTY_RICH_DETAILS } from './ServiceRichDetailsEditor';

export default function ServiceEditorPage({
  mode,
  svcForm,
  setSvcForm,
  categories,
  uploadingField,
  saving,
  onUploadSingle,
  onGenerateFaqs,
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Service Rating (1.0–5.0)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  value={svcForm.rating ?? 4.8}
                  onChange={(e) => setSvcForm({ ...svcForm, rating: e.target.value })}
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

          {/* Section 4: Multiple Images & Videos */}
          <ServiceMediaEditor
            form={svcForm}
            setForm={setSvcForm}
            uploadingField={uploadingField}
            onUploadSingle={onUploadSingle}
            sectionNumber="4"
          />

          {/* Section 5: Rich Details (Overview, Steps, Products, Care, FAQs) */}
          <ServiceRichDetailsEditor
            richDetails={svcForm.rich_details || EMPTY_RICH_DETAILS}
            onChange={(nextRich) => setSvcForm((prev) => ({ ...prev, rich_details: nextRich }))}
            uploadingField={uploadingField}
            onUploadSingle={onUploadSingle}
            onGenerateFaqs={onGenerateFaqs}
            sectionNumber="5"
          />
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
                {((svcForm.gallery_images?.length || 0) > 0 ||
                  svcForm.video_url ||
                  (svcForm.gallery_videos?.length || 0) > 0) && (
                  <span className="absolute bottom-2.5 right-2.5 bg-black/75 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                    {1 + (svcForm.gallery_images?.length || 0)} Photos
                    {svcForm.video_url || (svcForm.gallery_videos?.length || 0) > 0
                      ? ` • ${(svcForm.video_url ? 1 : 0) + (svcForm.gallery_videos?.length || 0)} Videos`
                      : ''}
                  </span>
                )}
              </div>

              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A132B] truncate">
                    {selectedCat?.name || 'Category'}
                    {selectedSub ? ` • ${selectedSub.name}` : ''}
                  </p>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#121014]">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {svcForm.rating || 4.8}
                  </span>
                </div>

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
