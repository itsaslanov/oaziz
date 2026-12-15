'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { adminFetch, adminFetchBlob } from '../adminApi';
import { adminButton, adminInput } from '../adminStyles';
import {
  CAMERA_CONTROLS,
  FONTS,
  FONT_STYLESHEET,
  LOOKS,
  SLOTS,
  analyzeScreens,
  canUseWebGL,
  createShowcaseRenderer,
  fontWeightFor,
  resolvePalette,
} from './showcaseEngine';

const STORAGE_KEY = 'oaziz-showcase-studio';
const EMPTY_SCREENS = { d1: null, p1: null, d2: null, p2: null };
const COVER_SIZE = { width: 1600, height: 1000 };
const BEHANCE_SIZE = { width: 3200, height: 2000 };
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const sectionTitle = 'mb-3 flex items-center gap-2 text-[13px] font-bold text-neutral-100';
const stepDot =
  'inline-grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold text-black';
const mutedText = 'text-xs font-semibold leading-5 text-neutral-500';

function chipClass(active) {
  return `inline-flex min-h-9 items-center rounded-full border px-3 text-[13px] font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-40 ${
    active
      ? 'border-white bg-white text-black'
      : 'border-white/[0.10] bg-white/[0.045] text-neutral-300 hover:border-white/[0.22] hover:text-white'
  }`;
}

function readSaved() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null') || {};
  } catch {
    return {};
  }
}

function hostLabel(url) {
  try {
    const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file could not be read as an image.'));
    img.src = src;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image.'))), type, quality);
  });
}

function slugify(value) {
  return (
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'cover'
  );
}

export default function ShowcaseStudio({
  projectName = '',
  description = '',
  previewUrl = '',
  onClose,
  onUseCover,
  onPageInfo,
}) {
  const saved = useMemo(() => readSaved(), []);
  const [screens, setScreens] = useState(EMPTY_SCREENS);
  const [screensVersion, setScreensVersion] = useState(0);
  const [look, setLook] = useState(LOOKS[saved.look] ? saved.look : 'grid');
  const [cam, setCam] = useState(() => ({ ...LOOKS[LOOKS[saved.look] ? saved.look : 'grid'].cam, ...(saved.cam || {}) }));
  const [colors, setColors] = useState({ theme: saved.theme || 'auto', tint: saved.tint || 'auto', accent: null });
  const [text, setText] = useState({
    show: false,
    name: projectName,
    description,
    font: saved.font || 'Inter',
    weight: saved.weight || 'light',
    position: saved.position || 'top',
  });
  const [captureUrl, setCaptureUrl] = useState(previewUrl);
  const [capturing, setCapturing] = useState(false);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [fontTick, setFontTick] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [webgl] = useState(() => canUseWebGL());

  const rendererRef = useRef(null);
  const previewRef = useRef(null);
  const thumbRefs = useRef({});
  const fileRef = useRef(null);
  const pendingSlot = useRef('d1');
  const dialogRef = useRef(null);
  const screensRef = useRef(EMPTY_SCREENS);

  const analysis = useMemo(() => analyzeScreens(screens), [screens]);
  const palette = useMemo(() => resolvePalette(analysis, colors), [analysis, colors]);
  const browserLabel = hostLabel(captureUrl || previewUrl);
  const textForRender = text.show ? text : null;

  /* ---------- renderer lifecycle ---------- */
  useEffect(() => {
    if (!webgl) return undefined;
    rendererRef.current = createShowcaseRenderer();
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [webgl]);

  // Free object URLs when the studio closes.
  useEffect(() => () => {
    Object.values(screensRef.current).forEach((img) => img?.dataset.url && URL.revokeObjectURL(img.dataset.url));
  }, []);

  /* ---------- fonts for the title ---------- */
  useEffect(() => {
    if (document.getElementById('showcase-fonts')) return;
    const link = document.createElement('link');
    link.id = 'showcase-fonts';
    link.rel = 'stylesheet';
    link.href = FONT_STYLESHEET;
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    if (!document.fonts) return;
    const weight = fontWeightFor(text.font, text.weight);
    Promise.all([
      document.fonts.load(`${weight} 58px "${text.font}"`),
      document.fonts.load('400 21px "Inter"'),
    ])
      .catch(() => {})
      .finally(() => setFontTick((t) => t + 1));
  }, [text.font, text.weight]);

  /* ---------- persist preferences ---------- */
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ look, cam, theme: colors.theme, tint: colors.tint, font: text.font, weight: text.weight, position: text.position }),
      );
    } catch {
      /* storage unavailable */
    }
  }, [look, cam, colors.theme, colors.tint, text.font, text.weight, text.position]);

  /* ---------- drawing ---------- */
  const renderOptions = useCallback(
    (overrides = {}) => ({
      screens,
      screensVersion,
      url: browserLabel,
      palette,
      look,
      cam,
      text: textForRender,
      ...overrides,
    }),
    [screens, screensVersion, browserLabel, palette, look, cam, textForRender],
  );

  useEffect(() => {
    const renderer = rendererRef.current;
    const canvas = previewRef.current;
    if (!renderer || !canvas) return undefined;
    const frame = requestAnimationFrame(() => renderer.render(canvas, 1600, 1000, renderOptions()));
    return () => cancelAnimationFrame(frame);
  }, [renderOptions, fontTick]);

  // Look thumbnails only change with the screens and colours, not every slider move.
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return undefined;
    const timer = setTimeout(() => {
      for (const key of Object.keys(LOOKS)) {
        const canvas = thumbRefs.current[key];
        if (canvas) {
          renderer.render(canvas, 480, 300, renderOptions({ look: key, cam: LOOKS[key].cam, text: null }));
        }
      }
      // Re-draw the main preview last so it uses the right scene.
      if (previewRef.current) renderer.render(previewRef.current, 1600, 1000, renderOptions());
    }, 140);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screensVersion, palette, browserLabel]);

  /* ---------- screens ---------- */
  // screensRef is updated right away so quick successive adds see each other.
  const commitScreens = useCallback((next) => {
    screensRef.current = next;
    setScreens(next);
    setScreensVersion((v) => v + 1);
  }, []);

  const setScreen = useCallback(
    (slot, img) => {
      const previous = screensRef.current[slot];
      if (previous?.dataset.url) URL.revokeObjectURL(previous.dataset.url);
      commitScreens({ ...screensRef.current, [slot]: img });
    },
    [commitScreens],
  );

  const addBlob = useCallback(
    async (blob, slot) => {
      const url = URL.createObjectURL(blob);
      try {
        const img = await loadImage(url);
        img.dataset.url = url;
        let target = slot;
        if (!target) {
          const tall = img.height > img.width;
          const order = tall ? ['p1', 'p2', 'd1', 'd2'] : ['d1', 'd2', 'p1', 'p2'];
          target = order.find((key) => !screensRef.current[key]) || order[0];
        }
        setScreen(target, img);
        const kind = SLOTS.find((s) => s.key === target).kind;
        const ratio = img.height / img.width;
        if (kind === 'phone' && ratio < 1.6) {
          setNotice('That image is not phone-shaped, so it was cropped to fill the phone screen.');
        } else if (kind === 'desk' && (ratio > 0.8 || ratio < 0.45)) {
          setNotice('The image was cropped to a 16:10 browser window, keeping the top.');
        }
      } catch (loadError) {
        URL.revokeObjectURL(url);
        setError(loadError.message);
      }
    },
    [setScreen],
  );

  const handleFiles = (files, slot = null) => {
    setError('');
    setNotice('');
    [...files]
      .filter((file) => file.type.startsWith('image/'))
      .slice(0, 4)
      .forEach((file, index) => addBlob(file, index === 0 ? slot : null));
  };

  const removeScreen = (slot) => {
    const previous = screensRef.current[slot];
    if (previous?.dataset.url) URL.revokeObjectURL(previous.dataset.url);
    commitScreens({ ...screensRef.current, [slot]: null });
  };

  const pickFile = (slot) => {
    pendingSlot.current = slot;
    fileRef.current?.click();
  };

  const capture = async () => {
    setError('');
    setNotice('');
    setCapturing(true);
    try {
      const results = await Promise.allSettled(
        ['desktop', 'mobile'].map((device) =>
          adminFetchBlob('/api/admin/screenshot', {
            method: 'POST',
            body: JSON.stringify({ url: captureUrl, device }),
          }),
        ),
      );
      const [desktop, mobile] = results;
      if (desktop.status === 'fulfilled') {
        await addBlob(desktop.value.blob, 'd1');
        const decode = (name) => {
          try {
            return decodeURIComponent(desktop.value.headers.get(name) || '');
          } catch {
            return '';
          }
        };
        const info = { name: decode('X-Page-Name'), description: decode('X-Page-Description') };
        if (info.name || info.description) {
          // Fill only what is still empty, never overwrite your own text.
          setText((current) => ({
            ...current,
            name: current.name.trim() ? current.name : info.name,
            description: current.description.trim() ? current.description : info.description,
          }));
          onPageInfo?.(info);
        }
      }
      if (mobile.status === 'fulfilled') await addBlob(mobile.value.blob, 'p1');
      const failed = results.find((r) => r.status === 'rejected');
      if (failed) {
        setError(failed.reason?.message || 'Capture failed.');
      } else {
        setNotice('Screenshots captured. Pick a look and press “Use as cover”.');
      }
    } finally {
      setCapturing(false);
    }
  };

  /* ---------- paste + escape ---------- */
  useEffect(() => {
    const onPaste = (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const item = [...(event.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
      if (!item) return;
      event.preventDefault();
      addBlob(item.getAsFile(), null);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addBlob]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [busy, onClose]);

  /* ---------- export ---------- */
  const renderAt = (size) => {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    rendererRef.current.render(canvas, size.width, size.height, renderOptions());
    return canvas;
  };

  const useAsCover = async () => {
    if (!rendererRef.current) return;
    setBusy('upload');
    setError('');
    setNotice('');
    try {
      const big = renderAt(BEHANCE_SIZE);
      const cover = document.createElement('canvas');
      cover.width = COVER_SIZE.width;
      cover.height = COVER_SIZE.height;
      const g = cover.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(big, 0, 0, COVER_SIZE.width, COVER_SIZE.height);
      const blob = await canvasToBlob(cover, 'image/webp', 0.88);
      if (blob.size > MAX_UPLOAD_BYTES) throw new Error('The cover is larger than 5 MB.');
      const file = new File([blob], `${slugify(projectName)}-cover.webp`, { type: 'image/webp' });
      const form = new FormData();
      form.append('file', file);
      const payload = await adminFetch('/api/admin/upload-image', { method: 'POST', body: form });
      onUseCover?.(payload.url);
    } catch (uploadError) {
      setError(uploadError.message);
      setBusy('');
    }
  };

  const downloadBehance = async () => {
    if (!rendererRef.current) return;
    setBusy('download');
    setError('');
    try {
      const blob = await canvasToBlob(renderAt(BEHANCE_SIZE), 'image/jpeg', 0.92);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slugify(projectName)}-${look}-3200x2000.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (downloadError) {
      setError(downloadError.message);
    } finally {
      setBusy('');
    }
  };

  /* ---------- UI helpers ---------- */
  const chooseLook = (key) => {
    setLook(key);
    setCam({ ...LOOKS[key].cam });
  };
  const updateText = (field, value) => setText((current) => ({ ...current, [field]: value }));
  const fixedWeight = Boolean(FONTS.find((f) => f.family === text.font)?.fixedWeight);
  const hasOwnScreens = Boolean(screens.d1 || screens.p1);

  const detectLabel = [
    analysis.empty ? 'Sample screens' : analysis.lum > 0.55 ? 'Light screens' : 'Dark screens',
    palette.accent ? `accent ${palette.accent}${colors.accent ? ' (yours)' : ''}` : 'neutral',
    palette.tint ? 'tinted background' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const slotTile = (slot) => {
    const img = screens[slot.key];
    return (
      <div key={slot.key} className="relative">
        <button
          type="button"
          onClick={() => pickFile(slot.key)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleFiles(event.dataTransfer.files, slot.key);
          }}
          className={`grid w-full gap-1.5 rounded-md border p-1.5 text-left transition-colors duration-150 hover:border-white/[0.24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
            img ? 'border-white/[0.14] bg-white/[0.04]' : 'border-dashed border-white/[0.14] bg-black/30'
          }`}
        >
          <span
            className="grid h-20 place-items-center rounded bg-black/40 bg-cover bg-top text-[11px] font-semibold text-neutral-500"
            style={img ? { backgroundImage: `url(${img.dataset.url})` } : undefined}
          >
            {img ? '' : 'Click, drop or paste'}
          </span>
          <span className="px-0.5 text-xs font-bold text-neutral-300">{slot.label}</span>
        </button>
        {img && (
          <button
            type="button"
            aria-label={`Remove ${slot.label}`}
            onClick={() => removeScreen(slot.key)}
            className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-black/70 text-xs text-white hover:bg-black"
          >
            ×
          </button>
        )}
      </div>
    );
  };

  // Portaled to <body>: the admin panels use backdrop-filter, which would
  // otherwise trap this fixed overlay inside the form.
  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Generate cover"
      className="fixed inset-0 z-[90] flex flex-col bg-[#060607]/95 text-white outline-none backdrop-blur-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-base font-bold">Generate cover</h2>
          <p className="truncate text-xs font-semibold text-neutral-500">
            {projectName || 'Untitled project'} · 1600×1000 WebP for the Work section
          </p>
        </div>
        <button type="button" onClick={onClose} disabled={busy === 'upload'} className={adminButton.ghost}>
          Close
        </button>
      </header>

      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden">
        {/* preview */}
        <section className="flex min-h-0 flex-col gap-4 p-4 sm:p-6 lg:overflow-y-auto" aria-label="Preview">
          <div
            className={`relative mx-auto w-full max-w-[1100px] overflow-hidden rounded-lg border bg-black shadow-[0_30px_90px_rgba(0,0,0,0.5)] ${
              dragOver ? 'border-white/60' : 'border-white/[0.10]'
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              handleFiles(event.dataTransfer.files);
            }}
          >
            {webgl ? (
              <canvas ref={previewRef} width={1600} height={1000} className="block aspect-[16/10] w-full" />
            ) : (
              <div className="grid aspect-[16/10] place-items-center p-6 text-center text-sm text-neutral-400">
                This browser can’t run the 3D preview (WebGL is off).
              </div>
            )}
            {dragOver && (
              <div className="absolute inset-0 grid place-items-center bg-black/60 text-lg font-bold">Drop screenshots</div>
            )}
          </div>

          <div className="mx-auto flex w-full max-w-[1100px] flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={useAsCover}
              disabled={!webgl || Boolean(busy) || capturing}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-white px-5 text-sm font-bold text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === 'upload' ? 'Uploading…' : 'Use as cover'}
            </button>
            <button
              type="button"
              onClick={downloadBehance}
              disabled={!webgl || Boolean(busy) || capturing}
              className={adminButton.secondary}
            >
              {busy === 'download' ? 'Preparing…' : 'Download 3200×2000 for Behance'}
            </button>
            {!hasOwnScreens && <span className={mutedText}>Showing sample screens.</span>}
          </div>

          <div className="mx-auto w-full max-w-[1100px]" aria-live="polite">
            {error && (
              <p className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-3 py-2 text-sm font-semibold text-red-100">
                {error}
              </p>
            )}
            {!error && notice && <p className={mutedText}>{notice}</p>}
          </div>
        </section>

        {/* controls */}
        <aside className="min-h-0 border-t border-white/[0.08] bg-white/[0.02] p-4 sm:p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="grid gap-7">
            <section>
              <h3 className={sectionTitle}>
                <span className={stepDot}>1</span>Screenshots
              </h3>
              <div className="flex gap-2">
                <input
                  className={`${adminInput} min-w-0 flex-1`}
                  value={captureUrl}
                  onChange={(event) => setCaptureUrl(event.target.value)}
                  placeholder="https://your-project.com"
                  aria-label="Page to capture"
                />
                <button
                  type="button"
                  onClick={capture}
                  disabled={capturing || !captureUrl.trim()}
                  className={adminButton.secondary}
                >
                  {capturing ? 'Capturing…' : 'Capture'}
                </button>
              </div>
              <p className={`${mutedText} mt-2`}>
                Takes a desktop and a phone screenshot of this page (about 10 seconds). Or add your own below.
              </p>
              <div className="mt-3 grid grid-cols-[1.5fr_1fr] gap-2">{SLOTS.slice(0, 2).map(slotTile)}</div>
              <details className="mt-2">
                <summary className="cursor-pointer py-1 text-xs font-bold text-neutral-500 hover:text-neutral-300">
                  Extra screens (shown behind)
                </summary>
                <div className="mt-2 grid grid-cols-[1.5fr_1fr] gap-2">{SLOTS.slice(2).map(slotTile)}</div>
              </details>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                  handleFiles(event.target.files, pendingSlot.current);
                  event.target.value = '';
                }}
              />
            </section>

            <section>
              <h3 className={sectionTitle}>
                <span className={stepDot}>2</span>Look
              </h3>
              <div className="grid gap-2">
                {Object.entries(LOOKS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={look === key}
                    onClick={() => chooseLook(key)}
                    className={`grid grid-cols-[128px_minmax(0,1fr)] items-center gap-3 rounded-md border p-1.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                      look === key ? 'border-white bg-white/[0.07]' : 'border-white/[0.10] bg-white/[0.03] hover:border-white/[0.22]'
                    }`}
                  >
                    {webgl ? (
                      <canvas
                        ref={(node) => {
                          thumbRefs.current[key] = node;
                        }}
                        width={480}
                        height={300}
                        className="block aspect-[16/10] w-full rounded bg-black"
                      />
                    ) : (
                      <span className="block aspect-[16/10] w-full rounded bg-black" />
                    )}
                    <span>
                      <span className="block text-sm font-bold">{item.name}</span>
                      <span className="block text-xs font-semibold text-neutral-500">{item.description}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h3 className={sectionTitle}>
                <span className={stepDot}>3</span>Colours
              </h3>
              <div className="flex items-center gap-2.5 rounded-md bg-white/[0.04] p-2.5 text-xs font-semibold text-neutral-300">
                <span
                  className="size-6 shrink-0 rounded-full ring-1 ring-white/20"
                  style={{ background: `linear-gradient(${palette.top}, ${palette.bot})` }}
                />
                <span className="size-6 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: palette.accent || palette.glow }} />
                <span className="min-w-0">{detectLabel}</span>
              </div>
              <div className="mt-3 grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5">
                <span className={mutedText}>Scene</span>
                <div className="flex flex-wrap gap-1.5">
                  {[['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light']].map(([value, label]) => (
                    <button key={value} type="button" className={chipClass(colors.theme === value)} aria-pressed={colors.theme === value} onClick={() => setColors((c) => ({ ...c, theme: value }))}>
                      {label}
                    </button>
                  ))}
                </div>
                <span className={mutedText}>Background</span>
                <div className="flex flex-wrap gap-1.5">
                  {[['auto', 'Auto'], ['neutral', 'Neutral'], ['color', 'Brand']].map(([value, label]) => (
                    <button key={value} type="button" className={chipClass(colors.tint === value)} aria-pressed={colors.tint === value} onClick={() => setColors((c) => ({ ...c, tint: value }))}>
                      {label}
                    </button>
                  ))}
                </div>
                <label htmlFor="showcase-accent" className={mutedText}>
                  Accent
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="showcase-accent"
                    type="color"
                    value={palette.accent || '#888888'}
                    onChange={(event) => setColors((c) => ({ ...c, accent: event.target.value }))}
                    className="h-9 w-11 cursor-pointer rounded-md border border-white/[0.12] bg-transparent p-0.5"
                  />
                  <button type="button" className={chipClass(!colors.accent)} aria-pressed={!colors.accent} onClick={() => setColors((c) => ({ ...c, accent: null }))}>
                    Auto
                  </button>
                </div>
              </div>
            </section>

            <section>
              <h3 className={sectionTitle}>
                <span className={stepDot}>4</span>Text
              </h3>
              <label className="flex min-h-9 items-center gap-2 text-sm font-semibold text-neutral-300">
                <input
                  type="checkbox"
                  checked={text.show}
                  onChange={(event) => updateText('show', event.target.checked)}
                  className="size-4 accent-white"
                />
                Show name and description
              </label>
              <p className={mutedText}>Usually off for oaziz.cc (the card shows the name). Nice for Behance.</p>
              <div className={`mt-3 grid gap-2.5 ${text.show ? '' : 'pointer-events-none opacity-40'}`}>
                <input className={adminInput} value={text.name} maxLength={40} onChange={(event) => updateText('name', event.target.value)} placeholder="App name" aria-label="App name" />
                <input className={adminInput} value={text.description} maxLength={120} onChange={(event) => updateText('description', event.target.value)} placeholder="One line about what it does" aria-label="Description" />
                <select className={adminInput} value={text.font} onChange={(event) => updateText('font', event.target.value)} aria-label="Font">
                  {FONTS.map((font) => (
                    <option key={font.family} value={font.family}>
                      {font.family}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1.5">
                  {[['light', 'Light'], ['regular', 'Regular'], ['bold', 'Bold']].map(([value, label]) => (
                    <button key={value} type="button" disabled={fixedWeight} className={chipClass(text.weight === value)} aria-pressed={text.weight === value} onClick={() => updateText('weight', value)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`${mutedText} mr-1`}>Position</span>
                  {[['top', 'Top'], ['bottom', 'Bottom']].map(([value, label]) => (
                    <button key={value} type="button" className={chipClass(text.position === value)} aria-pressed={text.position === value} onClick={() => updateText('position', value)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <details>
              <summary className="cursor-pointer py-1 text-[13px] font-bold text-neutral-300 hover:text-white">Fine-tune camera</summary>
              <div className="mt-3 grid gap-1.5">
                {CAMERA_CONTROLS.map((control) => (
                  <label key={control.key} className="grid grid-cols-[84px_minmax(0,1fr)_44px] items-center gap-3 text-xs font-semibold text-neutral-500">
                    {control.label}
                    <input
                      type="range"
                      min={control.min}
                      max={control.max}
                      step={control.step}
                      value={cam[control.key]}
                      onChange={(event) => setCam((c) => ({ ...c, [control.key]: Number(event.target.value) }))}
                      className="w-full accent-white"
                    />
                    <span className="text-right tabular-nums">
                      {control.unit === '×' ? cam[control.key].toFixed(2) : Math.round(cam[control.key])}
                      {control.unit}
                    </span>
                  </label>
                ))}
                <button type="button" onClick={() => setCam({ ...LOOKS[look].cam })} className={`${adminButton.ghost} mt-1 justify-self-start`}>
                  Reset camera
                </button>
              </div>
            </details>
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
}
