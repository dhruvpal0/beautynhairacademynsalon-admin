import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Loader2,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Video
} from 'lucide-react';

export const EMPTY_RICH_DETAILS = {
  overview_text: '',
  overview_images: [],
  procedure_steps: [],
  benefits: [],
  products_used: [],
  suitable_for: '',
  before_care: [],
  after_care: [],
  faqs: [],
  extra_sections: [],
  illustrative_comparisons: [],
  gallery_meta: []
};

function parseRichDetailsSafe(raw) {
  let obj = raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      obj = JSON.parse(raw);
    } catch {
      obj = {};
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) obj = {};
  return { ...EMPTY_RICH_DETAILS, ...obj };
}

export default function ServiceRichDetailsEditor({
  richDetails,
  onChange,
  uploadingField,
  onUploadSingle,
  onGenerateFaqs,
  sectionNumber = '5'
}) {
  const details = parseRichDetailsSafe(richDetails);

  const [overviewImgUrl, setOverviewImgUrl] = useState('');
  const [newBenefit, setNewBenefit] = useState('');
  const [newBeforeCare, setNewBeforeCare] = useState('');
  const [newAfterCare, setNewAfterCare] = useState('');

  function patch(next) {
    onChange({ ...details, ...next });
  }

  /* -------- Overview Images -------- */
  async function handleOverviewImagesUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    let currentList = Array.isArray(details.overview_images) ? [...details.overview_images] : [];
    for (const file of files) {
      const url = await onUploadSingle(file, 'overview_images');
      if (url && !currentList.includes(url)) {
        currentList = [...currentList, url];
        patch({ overview_images: currentList });
      }
    }
  }

  function addOverviewImageUrl() {
    const clean = overviewImgUrl.trim();
    if (!clean) return;
    const current = details.overview_images || [];
    if (!current.includes(clean)) {
      patch({ overview_images: [...current, clean] });
    }
    setOverviewImgUrl('');
  }

  /* -------- Procedure Steps -------- */
  function addProcedureStep() {
    patch({
      procedure_steps: [
        ...(details.procedure_steps || []),
        { title: '', description: '', duration: '', image: '', video_url: '' }
      ]
    });
  }

  function updateStep(index, field, value) {
    const next = (details.procedure_steps || []).map((st, i) =>
      i === index ? { ...st, [field]: value } : st
    );
    patch({ procedure_steps: next });
  }

  function moveStep(index, direction) {
    const arr = [...(details.procedure_steps || [])];
    const target = index + direction;
    if (target < 0 || target >= arr.length) return;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    patch({ procedure_steps: arr });
  }

  function removeStep(index) {
    patch({
      procedure_steps: (details.procedure_steps || []).filter((_, i) => i !== index)
    });
  }

  /* -------- Simple Text Array Helpers (benefits, before_care, after_care) -------- */
  function addTextItem(key, value, resetFn) {
    const clean = value.trim();
    if (!clean) return;
    patch({ [key]: [...(details[key] || []), clean] });
    resetFn('');
  }

  function removeTextItem(key, idx) {
    patch({ [key]: (details[key] || []).filter((_, i) => i !== idx) });
  }

  /* -------- Products Used -------- */
  function addProduct() {
    patch({
      products_used: [...(details.products_used || []), { name: '', detail: '', image: '' }]
    });
  }

  function updateProduct(idx, field, val) {
    patch({
      products_used: (details.products_used || []).map((p, i) =>
        i === idx ? { ...p, [field]: val } : p
      )
    });
  }

  function removeProduct(idx) {
    patch({
      products_used: (details.products_used || []).filter((_, i) => i !== idx)
    });
  }

  /* -------- FAQs (1 to 5 per service) -------- */
  function addFaq() {
    const current = details.faqs || [];
    if (current.length >= 5) return;
    patch({ faqs: [...current, { question: '', answer: '' }] });
  }

  function updateFaq(idx, field, val) {
    patch({
      faqs: (details.faqs || []).map((f, i) => (i === idx ? { ...f, [field]: val } : f))
    });
  }

  function moveFaq(index, direction) {
    const arr = [...(details.faqs || [])];
    const target = index + direction;
    if (target < 0 || target >= arr.length) return;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    patch({ faqs: arr });
  }

  function removeFaq(idx) {
    patch({ faqs: (details.faqs || []).filter((_, i) => i !== idx) });
  }

  function clearFaqs() {
    patch({ faqs: [] });
  }

  /* -------- Extra Custom Sections -------- */
  function addExtraSection() {
    patch({
      extra_sections: [...(details.extra_sections || []), { title: '', content: '', image: '' }]
    });
  }

  function updateExtraSection(idx, field, val) {
    patch({
      extra_sections: (details.extra_sections || []).map((sec, i) =>
        i === idx ? { ...sec, [field]: val } : sec
      )
    });
  }

  function removeExtraSection(idx) {
    patch({
      extra_sections: (details.extra_sections || []).filter((_, i) => i !== idx)
    });
  }

  /* -------- Illustrative Before & After Comparisons -------- */
  function addComparison() {
    patch({
      illustrative_comparisons: [
        ...(details.illustrative_comparisons || []),
        {
          key: `ai-style-preview-${Date.now()}`,
          title: 'Illustrative Before & After',
          description: '',
          before_image: '',
          after_image: '',
          result_detail_image: '',
          comparison_image: '',
          before_alt: '',
          after_alt: '',
          detail_alt: '',
          comparison_alt: '',
          source: 'ai-generated',
          illustration_only: true,
          disclosure: 'AI-generated illustration — not actual client results. Finish may vary.'
        }
      ]
    });
  }

  function updateComparison(idx, field, val) {
    patch({
      illustrative_comparisons: (details.illustrative_comparisons || []).map((c, i) => {
        if (i !== idx) return c;
        const next = { ...c, [field]: val };
        if (field === 'source') {
          next.illustration_only = val !== 'owner-verified';
          if (val !== 'owner-verified' && !next.disclosure) {
            next.disclosure = 'AI-generated illustration — not actual client results. Finish may vary.';
          }
        }
        return next;
      })
    });
  }

  function removeComparison(idx) {
    patch({
      illustrative_comparisons: (details.illustrative_comparisons || []).filter((_, i) => i !== idx)
    });
  }

  return (
    <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-6 shadow-2xs">
      <div className="border-b border-stone-100 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#121014]">
            {sectionNumber}. Full Service Details (Overview, Step-by-Step Process &amp; More)
          </h3>
          <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
            Empty sections stay hidden on website automatically
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Every field below is optional. Add only what you want shown on the service page — anything left blank will not show to customers.
        </p>
      </div>

      {/* A. Service Overview (Text + Images) */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
            <FileText className="w-4 h-4" /> A. Detailed Overview &amp; Overview Images
          </h4>
          <label className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer transition">
            {uploadingField === 'overview_images' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {uploadingField === 'overview_images' ? 'Uploading...' : 'Upload Overview Images'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={Boolean(uploadingField)}
              onChange={handleOverviewImagesUpload}
            />
          </label>
        </div>

        <textarea
          rows={3}
          placeholder="Write a detailed overview of how this service works, who it is best for, and expected glow/results..."
          value={details.overview_text}
          onChange={(e) => patch({ overview_text: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs leading-relaxed focus:outline-none focus:border-[#7A132B]"
        />

        <div className="flex gap-2">
          <input
            type="url"
            placeholder="Or paste Overview Image URL & click Add"
            value={overviewImgUrl}
            onChange={(e) => setOverviewImgUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addOverviewImageUrl();
              }
            }}
            className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
          />
          <button
            type="button"
            onClick={addOverviewImageUrl}
            className="inline-flex items-center gap-1 bg-white border border-stone-300 hover:border-[#7A132B] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {(details.overview_images || []).length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {details.overview_images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative rounded-xl overflow-hidden border border-stone-200 bg-white"
              >
                <img src={url} alt={`Overview ${idx + 1}`} className="w-full h-24 object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      overview_images: details.overview_images.filter((_, i) => i !== idx)
                    })
                  }
                  className="absolute top-1.5 right-1.5 bg-white/95 text-red-600 p-1 rounded-full shadow-xs hover:bg-red-50 cursor-pointer"
                  title="Remove overview image"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* B. Step-by-Step Procedure (Text + Image + Video per step) */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
              <ListChecks className="w-4 h-4" /> B. Step-by-Step Procedure (Text, Image &amp; Video per Step)
            </h4>
            <p className="text-[11px] text-gray-500">
              Show customers the exact step-by-step process with photos/videos &amp; text for each step.
            </p>
          </div>
          <button
            type="button"
            onClick={addProcedureStep}
            className="inline-flex items-center gap-1.5 bg-[#7A132B] hover:bg-[#121014] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add Process Step
          </button>
        </div>

        {(details.procedure_steps || []).length === 0 ? (
          <p className="text-xs text-gray-400 italic">
            No step-by-step procedure added yet (won&apos;t show on service page until added).
          </p>
        ) : (
          <div className="space-y-4">
            {details.procedure_steps.map((step, idx) => {
              const imgKey = `step-img-${idx}`;
              const vidKey = `step-vid-${idx}`;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#121014]">
                      <span className="w-6 h-6 rounded-full bg-[#7A132B] text-white text-[11px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      Step {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === details.procedure_steps.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStep(idx)}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                        title="Delete Step"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-gray-600 block mb-1">
                        Step Title *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Deep Cleansing & Hydro-Exfoliation"
                        value={step.title}
                        onChange={(e) => updateStep(idx, 'title', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-gray-600 block mb-1">
                        Step Duration (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 10 mins"
                        value={step.duration}
                        onChange={(e) => updateStep(idx, 'duration', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-gray-600 block mb-1">
                      Step Text / Explanation
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Explain what happens in this step, products applied, and benefit..."
                      value={step.description}
                      onChange={(e) => updateStep(idx, 'description', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {/* Step Image */}
                    <div className="bg-stone-50 rounded-xl border border-stone-200/80 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-[#7A132B]" /> Step Image (Optional)
                        </span>
                        <label className="inline-flex items-center gap-1 bg-[#121014] hover:bg-[#7A132B] text-white text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer">
                          {uploadingField === imgKey ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Upload className="w-3 h-3" />
                          )}
                          {uploadingField === imgKey ? 'Uploading...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={Boolean(uploadingField)}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const url = await onUploadSingle(file, imgKey);
                              if (url) updateStep(idx, 'image', url);
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="url"
                        placeholder="Or paste Step Image URL"
                        value={step.image}
                        onChange={(e) => updateStep(idx, 'image', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px]"
                      />
                      {step.image && (
                        <div className="relative">
                          <img
                            src={step.image}
                            alt={`Step ${idx + 1}`}
                            className="w-full h-24 object-cover rounded-lg border border-stone-200"
                          />
                          <button
                            type="button"
                            onClick={() => updateStep(idx, 'image', '')}
                            className="absolute top-1 right-1 bg-white/90 text-red-600 p-1 rounded-full text-[10px] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Step Video */}
                    <div className="bg-stone-50 rounded-xl border border-stone-200/80 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                          <Video className="w-3.5 h-3.5 text-[#7A132B]" /> Step Video (Optional)
                        </span>
                        <label className="inline-flex items-center gap-1 bg-[#7A132B] hover:bg-[#121014] text-white text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer">
                          {uploadingField === vidKey ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Video className="w-3 h-3" />
                          )}
                          {uploadingField === vidKey ? 'Uploading...' : 'Upload'}
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            disabled={Boolean(uploadingField)}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const url = await onUploadSingle(file, vidKey);
                              if (url) updateStep(idx, 'video_url', url);
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="url"
                        placeholder="Or paste Step Video URL"
                        value={step.video_url}
                        onChange={(e) => updateStep(idx, 'video_url', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px]"
                      />
                      {step.video_url && (
                        <div className="relative">
                          <video
                            src={step.video_url}
                            controls
                            className="w-full h-24 rounded-lg bg-black object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => updateStep(idx, 'video_url', '')}
                            className="absolute top-1 right-1 bg-white/90 text-red-600 p-1 rounded-full text-[10px] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* C. Key Benefits & Suitable For */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" /> C. Key Benefits &amp; Ideal Suitability
        </h4>
        <div>
          <label className="text-[11px] font-bold text-gray-600 block mb-1">
            Suitable For (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. All skin types, sensitive skin, bridal pre-glow"
            value={details.suitable_for}
            onChange={(e) => patch({ suitable_for: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a benefit (e.g. Deep hydration & glass-skin finish)"
            value={newBenefit}
            onChange={(e) => setNewBenefit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTextItem('benefits', newBenefit, setNewBenefit);
              }
            }}
            className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
          />
          <button
            type="button"
            onClick={() => addTextItem('benefits', newBenefit, setNewBenefit)}
            className="bg-[#121014] hover:bg-[#7A132B] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        {(details.benefits || []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {details.benefits.map((b, idx) => (
              <span
                key={`${b}-${idx}`}
                className="inline-flex items-center gap-1.5 bg-white border border-rose-200 text-xs font-semibold text-[#121014] px-3 py-1.5 rounded-full"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {b}
                <button
                  type="button"
                  onClick={() => removeTextItem('benefits', idx)}
                  className="text-red-500 hover:text-red-700 cursor-pointer ml-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* D. Products & Brands Used */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
            <Package className="w-4 h-4" /> D. Branded Products &amp; Machines Used
          </h4>
          <button
            type="button"
            onClick={addProduct}
            className="inline-flex items-center gap-1 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Product
          </button>
        </div>

        {(details.products_used || []).map((prod, idx) => {
          const pKey = `prod-img-${idx}`;
          return (
            <div
              key={idx}
              className="bg-white rounded-xl border border-stone-200 p-3 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Product / Machine Name (e.g. O3+ Seaweed Kit)"
                  value={prod.name}
                  onChange={(e) => updateProduct(idx, 'name', e.target.value)}
                  className="px-3 py-2 rounded-lg border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  placeholder="Role / Short Detail"
                  value={prod.detail}
                  onChange={(e) => updateProduct(idx, 'detail', e.target.value)}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-stone-200 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {prod.image && (
                  <img
                    src={prod.image}
                    alt={prod.name || 'Product'}
                    className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                  />
                )}
                <input
                  type="url"
                  placeholder="Optional Product Image URL"
                  value={prod.image || ''}
                  onChange={(e) => updateProduct(idx, 'image', e.target.value)}
                  className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
                <label className="text-center bg-stone-100 hover:bg-rose-50 text-[#121014] text-[11px] font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                  {uploadingField === pKey ? 'Uploading...' : prod.image ? 'Change Photo' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={Boolean(uploadingField)}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const url = await onUploadSingle(file, pKey);
                      if (url) updateProduct(idx, 'image', url);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => removeProduct(idx)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  title="Remove product"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* E. Pre-Care & After-Care */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" /> E. Pre-Care &amp; After-Care Guidelines
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-gray-700">Before Appointment</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="e.g. Avoid retinoids 48h prior"
                value={newBeforeCare}
                onChange={(e) => setNewBeforeCare(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTextItem('before_care', newBeforeCare, setNewBeforeCare);
                  }
                }}
                className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() => addTextItem('before_care', newBeforeCare, setNewBeforeCare)}
                className="bg-[#121014] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                Add
              </button>
            </div>
            {(details.before_care || []).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => removeTextItem('before_care', idx)}
                  className="text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold text-gray-700">After Appointment</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="e.g. Apply SPF 50+ for 3 days"
                value={newAfterCare}
                onChange={(e) => setNewAfterCare(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTextItem('after_care', newAfterCare, setNewAfterCare);
                  }
                }}
                className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() => addTextItem('after_care', newAfterCare, setNewAfterCare)}
                className="bg-[#121014] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                Add
              </button>
            </div>
            {(details.after_care || []).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => removeTextItem('after_care', idx)}
                  className="text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* F. Service FAQs (1–5 custom FAQs per service) */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" /> F. Service FAQs ({(details.faqs || []).length} / 5)
            </h4>
            <p className="text-[11px] text-gray-500">
              Add 1 to 5 custom FAQs specific to this service. Leave empty on creation to auto-fill, or customize freely.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onGenerateFaqs && (
              <button
                type="button"
                disabled={uploadingField === 'generate_faqs'}
                onClick={onGenerateFaqs}
                className="inline-flex items-center gap-1 bg-white border border-rose-200 hover:border-[#7A132B] text-[#7A132B] text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer disabled:opacity-50"
              >
                {uploadingField === 'generate_faqs' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Auto-Fill 5 FAQs
              </button>
            )}
            {(details.faqs || []).length > 0 && (
              <button
                type="button"
                onClick={clearFaqs}
                className="inline-flex items-center gap-1 bg-white border border-stone-200 hover:border-red-300 text-red-600 text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={addFaq}
              disabled={(details.faqs || []).length >= 5}
              className="inline-flex items-center gap-1 bg-[#121014] hover:bg-[#7A132B] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />{' '}
              {(details.faqs || []).length >= 5 ? 'Max 5 FAQs' : 'Add FAQ'}
            </button>
          </div>
        </div>

        {(details.faqs || []).length === 0 && (
          <p className="text-xs text-gray-400 italic">
            No custom FAQs added yet — click &ldquo;Add FAQ&rdquo; to add 1–5 custom FAQs for this service.
          </p>
        )}

        {(details.faqs || []).map((faq, idx) => (
          <div key={idx} className="bg-white rounded-xl border border-stone-200 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold bg-rose-50 text-[#7A132B] px-2 py-1 rounded-md shrink-0">
                Q{idx + 1}
              </span>
              <input
                type="text"
                placeholder="Question (e.g. Is this safe for sensitive skin?)"
                value={faq.question}
                onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveFaq(idx, -1)}
                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-35 cursor-pointer"
                title="Move Up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={idx === (details.faqs || []).length - 1}
                onClick={() => moveFaq(idx, 1)}
                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 disabled:opacity-35 cursor-pointer"
                title="Move Down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => removeFaq(idx)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                title="Remove FAQ"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              rows={2}
              placeholder="Answer..."
              value={faq.answer}
              onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
            />
          </div>
        ))}
      </div>

      {/* G. Custom Extra Sections */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> G. More Custom Detail Blocks
            </h4>
            <p className="text-[11px] text-gray-500">
              Add any extra custom information block (e.g. Safety Standards, Salon Results, Things to Know) with optional image.
            </p>
          </div>
          <button
            type="button"
            onClick={addExtraSection}
            className="inline-flex items-center gap-1 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Section
          </button>
        </div>

        {(details.extra_sections || []).map((sec, idx) => {
          const exKey = `extra-img-${idx}`;
          return (
            <div key={idx} className="bg-white rounded-xl border border-stone-200 p-3 space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Section Heading (e.g. Why B&H Hygiene Matters)"
                  value={sec.title}
                  onChange={(e) => updateExtraSection(idx, 'title', e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => removeExtraSection(idx)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Section details / text..."
                value={sec.content}
                onChange={(e) => updateExtraSection(idx, 'content', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  placeholder="Optional Image URL"
                  value={sec.image}
                  onChange={(e) => updateExtraSection(idx, 'image', e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
                />
                <label className="inline-flex items-center gap-1 bg-stone-100 hover:bg-rose-50 text-[#121014] text-[11px] font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                  <Upload className="w-3 h-3" />
                  {uploadingField === exKey ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={Boolean(uploadingField)}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const url = await onUploadSingle(file, exKey);
                      if (url) updateExtraSection(idx, 'image', url);
                    }}
                  />
                </label>
                {sec.image && (
                  <img
                    src={sec.image}
                    alt={sec.title || 'Section'}
                    className="w-12 h-10 rounded-lg object-cover border border-stone-200"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* H. Illustrative Before & After Comparisons */}
      <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4" /> H. Illustrative Before &amp; After
            </h4>
            <p className="text-[11px] text-gray-500">
              Manage Before, After, Result Detail &amp; Comparison previews with mandatory AI illustration or owner-verified labeling.
            </p>
          </div>
          <button
            type="button"
            onClick={addComparison}
            className="inline-flex items-center gap-1 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Comparison
          </button>
        </div>

        {(details.illustrative_comparisons || []).map((comp, idx) => {
          const isAi = comp.source !== 'owner-verified';
          const roles = [
            { field: 'before_image', altField: 'before_alt', label: 'Before Photo' },
            { field: 'after_image', altField: 'after_alt', label: 'After Photo' },
            { field: 'result_detail_image', altField: 'detail_alt', label: 'Result Detail (Close-up)' },
            { field: 'comparison_image', altField: 'comparison_alt', label: 'Combined Comparison (Optional)' }
          ];
          return (
            <div key={comp.key || idx} className="bg-white rounded-xl border border-stone-200 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <input
                    type="text"
                    placeholder="Section Title (e.g. Illustrative Before & After)"
                    value={comp.title || ''}
                    onChange={(e) => updateComparison(idx, 'title', e.target.value)}
                    className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold"
                  />
                  <select
                    value={comp.source || 'ai-generated'}
                    onChange={(e) => updateComparison(idx, 'source', e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-bold bg-white"
                  >
                    <option value="ai-generated">AI-Generated Illustration</option>
                    <option value="owner-verified">Owner-Verified Client Photo</option>
                  </select>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isAi ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {isAi ? 'Illustration Only' : 'Verified Result'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeComparison(idx)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  title="Remove comparison block"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <textarea
                rows={2}
                placeholder="Caption / styling preview description..."
                value={comp.description || ''}
                onChange={(e) => updateComparison(idx, 'description', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
              />

              <input
                type="text"
                placeholder="Visible Disclosure (required for AI illustrations)"
                value={comp.disclosure || ''}
                onChange={(e) => updateComparison(idx, 'disclosure', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs text-amber-900 bg-amber-50/40"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {roles.map(({ field, altField, label }) => {
                  const upKey = `ba-${idx}-${field}`;
                  const imgVal = comp[field] || '';
                  return (
                    <div key={field} className="rounded-xl border border-stone-200/80 bg-stone-50/60 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#121014]">{label}</span>
                        <div className="flex items-center gap-1">
                          <label className="inline-flex items-center gap-1 bg-[#7A132B] hover:bg-[#121014] text-white text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer">
                            <Upload className="w-3 h-3" />
                            {uploadingField === upKey ? 'Uploading...' : imgVal ? 'Replace' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={Boolean(uploadingField)}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                const url = await onUploadSingle(file, upKey);
                                if (url) updateComparison(idx, field, url);
                              }}
                            />
                          </label>
                          {imgVal && (
                            <button
                              type="button"
                              onClick={() => updateComparison(idx, field, '')}
                              className="p-1 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                              title={`Remove ${label}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      {imgVal && (
                        <img
                          src={imgVal}
                          alt={comp[altField] || label}
                          className="w-full h-28 object-contain bg-[#FBF9F5] rounded-lg border border-stone-200"
                        />
                      )}
                      <input
                        type="url"
                        placeholder={`${label} URL`}
                        value={imgVal}
                        onChange={(e) => updateComparison(idx, field, e.target.value)}
                        className="w-full px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-[11px]"
                      />
                      <input
                        type="text"
                        placeholder={`${label} alt text`}
                        value={comp[altField] || ''}
                        onChange={(e) => updateComparison(idx, altField, e.target.value)}
                        className="w-full px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-[11px]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
