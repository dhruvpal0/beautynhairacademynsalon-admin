import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
  Video
} from 'lucide-react';

function parseMediaList(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return raw
        .split(/[\n,|]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export default function ServiceMediaEditor({
  form,
  setForm,
  uploadingField,
  onUploadSingle,
  sectionNumber = '4'
}) {
  const [extraImageUrl, setExtraImageUrl] = useState('');
  const [extraVideoUrl, setExtraVideoUrl] = useState('');
  const [batchProgress, setBatchProgress] = useState('');
  const [mediaNotice, setMediaNotice] = useState(null);

  const galleryImages = parseMediaList(form.gallery_images);
  const galleryVideos = parseMediaList(form.gallery_videos);
  const totalPhotosCount = (form.image ? 1 : 0) + galleryImages.length;
  const totalVideosCount = (form.video_url ? 1 : 0) + galleryVideos.length;

  async function handleMultiImageUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setMediaNotice(null);
    let added = 0;
    let failed = 0;

    for (let i = 0; i < files.length; i++) {
      setBatchProgress(`${i + 1}/${files.length}`);
      const url = await onUploadSingle(files[i], 'gallery_images');
      if (url) {
        added += 1;
        setForm((prev) => {
          const current = parseMediaList(prev.gallery_images);
          if (current.includes(url)) return prev;
          return {
            ...prev,
            gallery_images: [...current, url]
          };
        });
      } else {
        failed += 1;
      }
    }
    setBatchProgress('');
    if (failed > 0) {
      setMediaNotice({
        type: 'error',
        text: `${failed} image upload failed. Added ${added} image(s). Please check connection and click Save Changes after uploading.`
      });
    } else if (added > 0) {
      setMediaNotice({
        type: 'success',
        text: `${added} image(s) added to gallery below. Click "Save Changes" at the top to save them permanently.`
      });
    }
  }

  async function handleMultiVideoUpload(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setMediaNotice(null);
    let added = 0;
    let failed = 0;

    for (let i = 0; i < files.length; i++) {
      setBatchProgress(`${i + 1}/${files.length}`);
      const url = await onUploadSingle(files[i], 'gallery_videos');
      if (url) {
        added += 1;
        setForm((prev) => {
          const current = parseMediaList(prev.gallery_videos);
          if (current.includes(url)) return prev;
          return {
            ...prev,
            gallery_videos: [...current, url]
          };
        });
      } else {
        failed += 1;
      }
    }
    setBatchProgress('');
    if (failed > 0) {
      setMediaNotice({
        type: 'error',
        text: `${failed} video upload failed. Added ${added} video(s).`
      });
    } else if (added > 0) {
      setMediaNotice({
        type: 'success',
        text: `${added} video(s) added below. Click "Save Changes" at the top to save them permanently.`
      });
    }
  }

  function addExtraImageByUrl() {
    const clean = extraImageUrl.trim();
    if (!clean) return;
    setForm((prev) => {
      const current = parseMediaList(prev.gallery_images);
      if (current.includes(clean)) return prev;
      return {
        ...prev,
        gallery_images: [...current, clean]
      };
    });
    setExtraImageUrl('');
  }

  function moveGalleryImage(idx, dir) {
    setForm((prev) => {
      const arr = [...parseMediaList(prev.gallery_images)];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, gallery_images: arr };
    });
  }

  function removeGalleryImage(idx) {
    setForm((prev) => ({
      ...prev,
      gallery_images: parseMediaList(prev.gallery_images).filter((_, i) => i !== idx)
    }));
  }

  function promoteToPrimaryImage(url, idx) {
    setForm((prev) => {
      const rest = parseMediaList(prev.gallery_images).filter((_, i) => i !== idx);
      if (prev.image && prev.image !== url && !rest.includes(prev.image)) {
        rest.unshift(prev.image);
      }
      return { ...prev, image: url, gallery_images: rest };
    });
  }

  function addExtraVideoByUrl() {
    const clean = extraVideoUrl.trim();
    if (!clean) return;
    setForm((prev) => {
      const current = parseMediaList(prev.gallery_videos);
      if (current.includes(clean)) return prev;
      return {
        ...prev,
        gallery_videos: [...current, clean]
      };
    });
    setExtraVideoUrl('');
  }

  function removeGalleryVideo(idx) {
    setForm((prev) => ({
      ...prev,
      gallery_videos: parseMediaList(prev.gallery_videos).filter((_, i) => i !== idx)
    }));
  }

  return (
    <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-5 shadow-2xs">
      <div className="border-b border-stone-100 pb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#121014]">
            {sectionNumber}. Service Media Gallery (Multiple Images &amp; Videos via Cloudinary)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Primary image appears on service cards. Add extra photos &amp; videos to show in the service slider and when editing later.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold">
          <span className="bg-rose-50 text-[#7A132B] px-3 py-1 rounded-full">
            {totalPhotosCount} Photo{totalPhotosCount === 1 ? '' : 's'}
          </span>
          {totalVideosCount > 0 && (
            <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">
              {totalVideosCount} Video{totalVideosCount === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>

      {mediaNotice && (
        <div
          className={`px-4 py-2.5 rounded-2xl text-xs font-semibold border ${
            mediaNotice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {mediaNotice.text}
        </div>
      )}

      {/* Primary Image & Primary Video */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#7A132B]" /> Primary Cover Image *
            </span>
            <label className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
              {uploadingField === 'image' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {uploadingField === 'image' ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={Boolean(uploadingField)}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const url = await onUploadSingle(file, 'image');
                  if (url) setForm((prev) => ({ ...prev, image: url }));
                }}
              />
            </label>
          </div>
          <input
            type="url"
            placeholder="Or paste Primary Image URL"
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
          />
          {form.image ? (
            <img
              src={form.image}
              alt="Primary Preview"
              className="h-44 w-full object-cover rounded-xl border border-stone-200"
            />
          ) : (
            <div className="h-44 rounded-xl border-2 border-dashed border-stone-200 flex items-center justify-center text-xs text-gray-400">
              No primary image selected yet
            </div>
          )}
        </div>

        <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
              <Video className="w-4 h-4 text-[#7A132B]" /> Primary Video (Optional)
            </span>
            <label className="inline-flex items-center gap-1.5 bg-[#7A132B] hover:bg-[#121014] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
              {uploadingField === 'video_url' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Video className="w-3.5 h-3.5" />
              )}
              {uploadingField === 'video_url' ? 'Uploading...' : 'Upload Video'}
              <input
                type="file"
                accept="video/*"
                className="hidden"
                disabled={Boolean(uploadingField)}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const url = await onUploadSingle(file, 'video_url');
                  if (url) setForm((prev) => ({ ...prev, video_url: url }));
                }}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder="Or paste Video URL (MP4 / Cloudinary)"
              value={form.video_url}
              onChange={(e) => setForm({ ...form, video_url: e.target.value })}
              className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
            />
            {form.video_url && (
              <button
                type="button"
                onClick={() => setForm({ ...form, video_url: '' })}
                className="px-2.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                title="Remove video"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {form.video_url ? (
            <video
              src={form.video_url}
              controls
              className="h-44 w-full rounded-xl bg-black object-cover"
            />
          ) : (
            <div className="h-44 rounded-xl border-2 border-dashed border-stone-200 flex items-center justify-center text-xs text-gray-400">
              No primary video uploaded (optional)
            </div>
          )}
        </div>
      </div>

      {/* Additional Gallery Images (Multiple) */}
      <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#7A132B]" /> Additional Gallery Images ({galleryImages.length})
            </span>
            <p className="text-[11px] text-gray-500">
              Select multiple images at once or paste image URLs. All existing &amp; newly uploaded gallery photos show below.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
            {uploadingField === 'gallery_images' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {uploadingField === 'gallery_images'
              ? `Uploading ${batchProgress || '...'}`
              : 'Upload Multiple Images'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={Boolean(uploadingField)}
              onChange={handleMultiImageUpload}
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            placeholder="Paste additional image URL & click Add"
            value={extraImageUrl}
            onChange={(e) => setExtraImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addExtraImageByUrl();
              }
            }}
            className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
          />
          <button
            type="button"
            onClick={addExtraImageByUrl}
            className="inline-flex items-center gap-1 bg-white border border-stone-300 hover:border-[#7A132B] text-[#121014] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add URL
          </button>
        </div>

        {(galleryImages.length > 0 || uploadingField === 'gallery_images') && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {galleryImages.map((imgUrl, idx) => {
              const metaList = Array.isArray(form?.rich_details?.gallery_meta)
                ? form.rich_details.gallery_meta
                : [];
              const imgMeta = metaList.find((m) => m?.url === imgUrl);
              return (
              <div
                key={`${imgUrl}-${idx}`}
                className="relative group rounded-xl overflow-hidden border border-stone-200 bg-white shadow-2xs"
              >
                <span className="absolute top-1.5 left-1.5 bg-black/70 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                  #{idx + 1}
                </span>
                {imgMeta?.source === 'ai-generated' && (
                  <span
                    className="absolute top-1.5 right-1.5 bg-amber-500/95 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md"
                    title={imgMeta.disclosure || 'AI-generated illustration'}
                  >
                    AI Preview
                  </span>
                )}
                <img
                  src={imgUrl}
                  alt={imgMeta?.caption || `Gallery ${idx + 1}`}
                  className="w-full h-24 object-cover"
                />
                {imgMeta?.caption && (
                  <p className="px-2 py-1 text-[10px] text-gray-600 truncate border-t border-stone-100 bg-stone-50" title={imgMeta.caption}>
                    {imgMeta.caption}
                  </p>
                )}
                <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-stone-100">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveGalleryImage(idx, -1)}
                      className="p-0.5 rounded hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                      title="Move Left"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === galleryImages.length - 1}
                      onClick={() => moveGalleryImage(idx, 1)}
                      className="p-0.5 rounded hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
                      title="Move Right"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => promoteToPrimaryImage(imgUrl, idx)}
                    className="text-[10px] font-bold text-[#7A132B] hover:underline flex items-center gap-0.5 cursor-pointer"
                    title="Make Primary Cover"
                  >
                    <Star className="w-3 h-3" /> Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(idx)}
                    className="text-red-500 hover:text-red-700 p-0.5 cursor-pointer"
                    title="Remove image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
            {uploadingField === 'gallery_images' && (
              <div className="h-32 rounded-xl border-2 border-dashed border-[#7A132B]/40 bg-rose-50/40 flex flex-col items-center justify-center gap-1.5 text-[11px] font-bold text-[#7A132B]">
                <Loader2 className="w-5 h-5 animate-spin" />
                Uploading {batchProgress}...
              </div>
            )}
          </div>
        )}
      </div>

      {/* Additional Videos (Multiple) */}
      <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
              <Video className="w-4 h-4 text-[#7A132B]" /> Additional Videos ({galleryVideos.length})
            </span>
            <p className="text-[11px] text-gray-500">
              Add extra before/after or treatment demo videos.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 bg-[#7A132B] hover:bg-[#121014] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
            {uploadingField === 'gallery_videos' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {uploadingField === 'gallery_videos'
              ? `Uploading ${batchProgress || '...'}`
              : 'Upload Videos'}
            <input
              type="file"
              accept="video/*"
              multiple
              className="hidden"
              disabled={Boolean(uploadingField)}
              onChange={handleMultiVideoUpload}
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            placeholder="Paste additional video URL & click Add"
            value={extraVideoUrl}
            onChange={(e) => setExtraVideoUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addExtraVideoByUrl();
              }
            }}
            className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
          />
          <button
            type="button"
            onClick={addExtraVideoByUrl}
            className="inline-flex items-center gap-1 bg-white border border-stone-300 hover:border-[#7A132B] text-[#121014] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add URL
          </button>
        </div>

        {(galleryVideos.length > 0 || uploadingField === 'gallery_videos') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {galleryVideos.map((vidUrl, idx) => (
              <div
                key={`${vidUrl}-${idx}`}
                className="rounded-xl overflow-hidden border border-stone-200 bg-white"
              >
                <video src={vidUrl} controls className="w-full h-32 bg-black object-cover" />
                <div className="px-3 py-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-gray-600 truncate">Video #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeGalleryVideo(idx)}
                    className="text-red-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            ))}
            {uploadingField === 'gallery_videos' && (
              <div className="h-36 rounded-xl border-2 border-dashed border-[#7A132B]/40 bg-rose-50/40 flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-[#7A132B]">
                <Loader2 className="w-5 h-5 animate-spin" />
                Uploading Video {batchProgress}...
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
