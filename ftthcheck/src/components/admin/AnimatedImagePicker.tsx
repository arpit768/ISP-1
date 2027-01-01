import { useState } from 'react';
import { Check, Image as ImageIcon, Link2, X } from 'lucide-react';
import { BUILT_IN_IMAGE_GALLERY, CMS_LIMITS, sanitizeMediaUrl } from '../../types/cms';

interface AnimatedImagePickerProps {
  value: string;
  onChange: (nextUrl: string) => void;
  allowEmpty?: boolean;
  label?: string;
}

export function AnimatedImagePicker({
  value,
  onChange,
  allowEmpty = false,
  label = 'Figure Image',
}: AnimatedImagePickerProps) {
  const [showGallery, setShowGallery] = useState(false);
  const safePreview = sanitizeMediaUrl(value);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
          <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          {label}
        </span>
        <div className="flex items-center gap-2">
          {allowEmpty && value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="btn-tactile inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
            >
              <X className="w-3 h-3" />
              Remove
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGallery((prev) => !prev)}
            className="btn-tactile text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            {showGallery ? 'Hide visual gallery' : `Browse gallery (${BUILT_IN_IMAGE_GALLERY.length})`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
        <div className="sm:col-span-8 space-y-2">
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              maxLength={CMS_LIMITS.mediaUrl}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={allowEmpty ? 'Optional https:// link or pick from gallery' : 'https:// link or pick from gallery'}
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-xs font-mono text-[var(--ink)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] leading-snug">
            All selected images automatically animate with scroll reveal, subtle motion, sheen hover, and zoom preview.
          </p>
        </div>

        <div className="sm:col-span-4">
          {safePreview ? (
            <div className="img-frame rounded-lg border border-[var(--line)] overflow-hidden bg-[var(--surface-muted)]">
              <img
                src={safePreview}
                alt="Selected image preview"
                referrerPolicy="no-referrer"
                className="w-full h-24 object-cover banner-img-animate"
              />
            </div>
          ) : (
            <div className="h-24 rounded-lg border border-dashed border-[var(--line)] bg-[var(--canvas)]/60 flex items-center justify-center text-[11px] text-[var(--ink-muted)]">
              {allowEmpty ? 'No banner image' : 'Pick an image below'}
            </div>
          )}
        </div>
      </div>

      {showGallery && (
        <div className="admin-tab-enter grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-2 border-t border-[var(--line)]">
          {BUILT_IN_IMAGE_GALLERY.map((item, idx) => {
            const selected = value === item.src;
            return (
              <button
                key={item.src}
                type="button"
                onClick={() => {
                  onChange(item.src);
                  setShowGallery(false);
                }}
                style={{ animationDelay: `${Math.min(idx, 10) * 20}ms` }}
                className={`stagger-row gallery-thumb group relative text-left rounded-lg border overflow-hidden cursor-pointer bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                  selected
                    ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                    : 'border-[var(--line)]'
                }`}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[var(--surface-muted)]">
                  <img
                    src={item.src}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="px-2 py-1.5 text-[11px] font-medium text-[var(--ink)] truncate">
                  {item.label}
                </p>
                {selected && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
