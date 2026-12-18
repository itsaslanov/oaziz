'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  WORK_CATEGORY_OPTIONS,
  getWorkCategoryLabel,
  normalizeWorkCategory,
} from '@/app/utils/workCategories';
import {
  WORK_STATUS_OPTIONS,
  parseSectionsText,
  parseStackText,
  sectionsToText,
  stackToText,
} from '@/app/utils/workDetailsFields';
import { adminFetch } from './adminApi';
import { getSourceLink } from '@/app/utils/linkKinds';
import {
  ClearIcon,
  EditIcon,
  PlusIcon,
  SaveIcon,
  TrashIcon,
} from './AdminActionIcons';
import AdminDataLoader from './AdminDataLoader';
import AdminDragHandle from './AdminDragHandle';
import AdminFieldRow from './AdminFieldRow';
import useSortableList from './useSortableList';
import {
  nextSortOrder,
  reorderByKey,
  reorderByOffset,
  withSortOrder,
} from '@/app/utils/sortableOrder';

// three.js is only downloaded when the studio is opened.
const ShowcaseStudio = dynamic(() => import('./showcase/ShowcaseStudio'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/80 text-sm font-semibold text-neutral-400">
      Opening studio…
    </div>
  ),
});
import {
  adminAlert,
  adminButton,
  adminCheckbox,
  adminIconButton,
  adminInput,
  adminPanel,
  adminPanelFooter,
  adminPanelHeader,
  adminTextarea,
} from './adminStyles';

const emptyWork = {
  id: '',
  projectNameEn: '',
  descriptionEn: '',
  projectNameKo: '',
  descriptionKo: '',
  roleEn: '',
  roleKo: '',
  sectionsEn: '',
  sectionsKo: '',
  workCategory: 'development',
  usedTech: '',
  stackText: '',
  year: '',
  status: '',
  projectImage: '',
  projectPreview: '',
  githubUrl: '',
  repoPrivate: false,
  isPublished: true,
};

const ACCEPTED_IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/avif';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function getImagePreviewSource(value) {
  if (!value) return '';

  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('//') ||
    value.startsWith('data:') ||
    value.startsWith('blob:')
  ) {
    return value;
  }

  return value.startsWith('/') ? value : `/${value}`;
}

function workToForm(work) {
  return {
    id: work.id,
    projectNameEn: work.translations?.en?.projectName || '',
    descriptionEn: work.translations?.en?.description || '',
    projectNameKo: work.translations?.ko?.projectName || '',
    descriptionKo: work.translations?.ko?.description || '',
    roleEn: work.translations?.en?.role || '',
    roleKo: work.translations?.ko?.role || '',
    sectionsEn: sectionsToText(work.translations?.en?.sections),
    sectionsKo: sectionsToText(work.translations?.ko?.sections),
    workCategory: normalizeWorkCategory(work.workCategory),
    usedTech: work.usedTech || '',
    stackText: stackToText(work.stack),
    year: work.year ?? '',
    status: work.status || '',
    projectImage: work.projectImage || '',
    projectPreview: work.projectPreview || '',
    githubUrl: work.githubUrl || '',
    repoPrivate: Boolean(work.repoPrivate),
    isPublished: Boolean(work.isPublished),
  };
}

function formToPayload(form, sortOrder) {
  return {
    id: form.id || undefined,
    workCategory: normalizeWorkCategory(form.workCategory),
    usedTech: form.usedTech,
    stack: parseStackText(form.stackText),
    year: form.year === '' ? null : Number(form.year),
    status: form.status || null,
    projectImage: form.projectImage,
    projectPreview: form.projectPreview,
    githubUrl: form.githubUrl,
    repoPrivate: form.repoPrivate,
    sortOrder,
    isPublished: form.isPublished,
    translations: {
      en: {
        projectName: form.projectNameEn,
        description: form.descriptionEn,
        role: form.roleEn,
        sections: parseSectionsText(form.sectionsEn),
      },
      ko: {
        projectName: form.projectNameKo || form.projectNameEn,
        description: form.descriptionKo || form.descriptionEn,
        role: form.roleKo || form.roleEn,
        sections: parseSectionsText(form.sectionsKo || form.sectionsEn),
      },
    },
  };
}

function workToOrderPayload(work) {
  return {
    id: work.id,
    workCategory: work.workCategory,
    usedTech: work.usedTech,
    stack: work.stack,
    year: work.year,
    status: work.status,
    projectImage: work.projectImage,
    projectPreview: work.projectPreview,
    githubUrl: work.githubUrl,
    repoPrivate: Boolean(work.repoPrivate),
    sortOrder: work.sortOrder,
    isPublished: Boolean(work.isPublished),
    translations: work.translations,
  };
}

export default function AdminWorksManager() {
  const [works, setWorks] = useState([]);
  const [form, setForm] = useState(emptyWork);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderDirty, setOrderDirty] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');
  const [orderError, setOrderError] = useState('');

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const loadWorks = async () => {
    setLoading(true);
    setError('');

    try {
      const payload = await adminFetch('/api/admin/works');
      setWorks(payload.works || []);
      setOrderDirty(false);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorks();
  }, []);

  const moveWork = (fromKey, targetKey) => {
    setWorks((rows) => {
      const next = reorderByKey(rows, fromKey, targetKey);
      return next === rows ? rows : next;
    });
    setOrderDirty(true);
    setOrderMessage('');
    setOrderError('');
  };

  const handleWorkDragKeyDown = (event, workId) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

    event.preventDefault();
    const offset = event.key === 'ArrowUp' ? -1 : 1;
    const next = reorderByOffset(works, workId, offset);

    if (next === works) return;

    setWorks(next);
    setOrderDirty(true);
    setOrderMessage('');
    setOrderError('');
  };

  const { listRef: worksListRef, draggingKey, startDrag } = useSortableList(moveWork);

  const persistOrder = async () => {
    const ordered = withSortOrder(works);

    await Promise.all(
      ordered.map((work) =>
        adminFetch(`/api/admin/works/${encodeURIComponent(work.id)}`, {
          method: 'PATCH',
          body: JSON.stringify(workToOrderPayload(work)),
        })
      )
    );

    setWorks(ordered);
    setOrderDirty(false);
    return ordered;
  };

  const saveOrder = async () => {
    if (!orderDirty || savingOrder) return;

    setSavingOrder(true);
    setOrderError('');
    setOrderMessage('');

    try {
      await persistOrder();
      setOrderMessage('Order saved.');
    } catch (saveError) {
      setOrderError(saveError.message);
      await loadWorks();
    } finally {
      setSavingOrder(false);
    }
  };

  if (loading && works.length === 0) {
    return <AdminDataLoader label="Loading works..." />;
  }

  const resetForm = () => {
    setEditingId('');
    setForm(emptyWork);
  };

  const handleEdit = (work) => {
    setEditingId(work.id);
    setForm(workToForm(work));
    setMessage('');
    setError('');
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    setMessage('');
    setError('');

    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    setUploadingImage(true);

    try {
      const uploadForm = new FormData();
      uploadForm.append('file', file);

      const payload = await adminFetch('/api/admin/upload-image', {
        method: 'POST',
        body: uploadForm,
      });

      updateForm('projectImage', payload.url);
      setMessage('Image uploaded. Save the work to store it.');
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const orderedWorks = orderDirty ? await persistOrder() : works;

      const path = editingId
        ? `/api/admin/works/${encodeURIComponent(editingId)}`
        : '/api/admin/works';
      const method = editingId ? 'PATCH' : 'POST';
      const existing = editingId
        ? orderedWorks.find((work) => work.id === editingId)
        : null;
      const sortOrder = existing?.sortOrder ?? nextSortOrder(orderedWorks);

      await adminFetch(path, {
        method,
        body: JSON.stringify(formToPayload(form, sortOrder)),
      });

      setMessage(editingId ? 'Work updated.' : 'Work created.');
      setOrderMessage('');
      setOrderError('');
      resetForm();
      await loadWorks();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (work) => {
    const confirmed = window.confirm(`Delete "${work.translations?.en?.projectName || work.id}"?`);

    if (!confirmed) return;

    setError('');
    setMessage('');

    try {
      if (orderDirty) {
        await persistOrder();
      }

      await adminFetch(`/api/admin/works/${encodeURIComponent(work.id)}`, {
        method: 'DELETE',
      });

      setMessage('Work deleted.');
      setOrderMessage('');
      setOrderError('');
      if (editingId === work.id) resetForm();
      await loadWorks();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(330px,0.85fr)] lg:items-start lg:gap-6">
      <form
        onSubmit={handleSubmit}
        className={adminPanel}
      >
        <div className={adminPanelHeader}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white">
                {editingId ? 'Edit work' : 'New work'}
              </h2>
              <p className="mt-1 text-sm font-semibold leading-6 text-neutral-500">
                Store English and Korean project content for the public portfolio.
              </p>
            </div>
            <span className="rounded-full border border-white/[0.10] bg-white/[0.045] px-3 py-1 text-xs font-bold text-neutral-400">
              {editingId ? 'Editing' : 'Creating'}
            </span>
          </div>
        </div>

        <AdminFieldRow label="Project name">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              value={form.projectNameEn}
              onChange={(event) => updateForm('projectNameEn', event.target.value)}
              placeholder="English"
              required
            />
            <input
              className={adminInput}
              value={form.projectNameKo}
              onChange={(event) => updateForm('projectNameKo', event.target.value)}
              placeholder="Korean"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow label="Description">
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              className={adminTextarea}
              value={form.descriptionEn}
              onChange={(event) => updateForm('descriptionEn', event.target.value)}
              placeholder="English description"
            />
            <textarea
              className={adminTextarea}
              value={form.descriptionKo}
              onChange={(event) => updateForm('descriptionKo', event.target.value)}
              placeholder="Korean description"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow label="Role" hint="Shown in the project details, e.g. “Solo · full stack”.">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              value={form.roleEn}
              onChange={(event) => updateForm('roleEn', event.target.value)}
              placeholder="English"
            />
            <input
              className={adminInput}
              value={form.roleKo}
              onChange={(event) => updateForm('roleKo', event.target.value)}
              placeholder="Korean"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow
          label="Sections"
          hint="Separate sections with a blank line. First line is the heading, the rest is the text."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              className={adminTextarea}
              value={form.sectionsEn}
              onChange={(event) => updateForm('sectionsEn', event.target.value)}
              placeholder={'What I built\nA room dashboard with live speaker status.\n\nChallenges\nLow-latency audio.'}
            />
            <textarea
              className={adminTextarea}
              value={form.sectionsKo}
              onChange={(event) => updateForm('sectionsKo', event.target.value)}
              placeholder="Korean (optional)"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow label="Year & status">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              type="number"
              min="1990"
              max="2100"
              value={form.year}
              onChange={(event) => updateForm('year', event.target.value)}
              placeholder="Year, e.g. 2026"
            />
            <select
              className={adminInput}
              value={form.status}
              onChange={(event) => updateForm('status', event.target.value)}
            >
              <option value="">No status</option>
              {WORK_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.labels.en}
                </option>
              ))}
            </select>
          </div>
        </AdminFieldRow>

        <AdminFieldRow
          label="Work type"
          hint="This controls where the post appears in the public Work section."
        >
          <div className="grid gap-2 sm:grid-cols-3">
            {WORK_CATEGORY_OPTIONS.map((option) => {
              const active = form.workCategory === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateForm('workCategory', option.value)}
                  className={`min-h-[86px] rounded-md border px-3 py-3 text-left transition-colors duration-150 ${
                    active
                      ? 'border-[#5164ff]/60 bg-[#2F44CE]/[0.18] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.055),0_0_22px_rgba(47,68,206,0.16)]'
                      : 'border-white/[0.10] bg-black/25 text-neutral-400 hover:border-white/[0.18] hover:bg-white/[0.04] hover:text-neutral-200'
                  }`}
                  aria-pressed={active}
                >
                  <span className="block text-sm font-bold">
                    {option.labels.en}
                  </span>
                  <span className="mt-1 block text-xs font-semibold leading-5 text-neutral-500">
                    {option.descriptions.en}
                  </span>
                </button>
              );
            })}
          </div>
        </AdminFieldRow>

        <AdminFieldRow
          label="Tech stack"
          hint="Separate each technology with a comma and a space. Most important first: the card shows only the first 3."
        >
          <input
            className={adminInput}
            value={form.usedTech}
            onChange={(event) => updateForm('usedTech', event.target.value)}
            placeholder="React, Next.js, Database"
          />
        </AdminFieldRow>

        <AdminFieldRow
          label="Grouped stack"
          hint="Project details only. One group per line: “Frontend: Next.js, Tailwind CSS”. Leave empty to show the tech stack above as one row."
        >
          <textarea
            className={adminTextarea}
            value={form.stackText}
            onChange={(event) => updateForm('stackText', event.target.value)}
            placeholder={'Frontend: Next.js, Tailwind CSS\nBackend: Node.js, Supabase\nIntegrations: Buy Me a Coffee'}
          />
        </AdminFieldRow>

        <AdminFieldRow
          label="Preview URL"
          hint="Live site, or the Behance page for design projects. “Generate cover” takes its screenshots from here."
        >
          <input
            className={adminInput}
            value={form.projectPreview}
            onChange={(event) => updateForm('projectPreview', event.target.value)}
            placeholder="https://"
          />
        </AdminFieldRow>

        <AdminFieldRow
          label="Image"
          hint="Upload an image, generate a 3D cover from your screenshots, or keep using a public filename/URL."
        >
          <div className="grid gap-3">
            <input
              className={adminInput}
              value={form.projectImage}
              onChange={(event) => updateForm('projectImage', event.target.value)}
              placeholder="ui.png or https://"
            />

            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`${adminButton.secondary} ${
                  uploadingImage ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                {uploadingImage ? 'Uploading...' : 'Upload image'}
                <input
                  className="sr-only"
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  disabled={uploadingImage}
                  onChange={handleImageUpload}
                />
              </label>

              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => setStudioOpen(true)}
                className={adminButton.secondary}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="mr-1.5 size-3.5" fill="currentColor">
                  <path d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16l-1.8-6.2L0 8l6.2-1.8z" />
                </svg>
                Generate cover
              </button>

              {form.projectImage && (
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => updateForm('projectImage', '')}
                  className={adminButton.ghost}
                >
                  Remove image
                </button>
              )}
            </div>

            {form.projectImage && (
              <div className="overflow-hidden rounded-md border border-white/[0.10] bg-black/35 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
                <img
                  className="aspect-[16/10] w-full rounded-[4px] object-cover"
                  src={getImagePreviewSource(form.projectImage)}
                  alt="Project preview"
                />
              </div>
            )}
          </div>
        </AdminFieldRow>


        <AdminFieldRow
          label="Source link"
          hint={
            form.githubUrl.trim()
              ? `Shows as “${getSourceLink(form.githubUrl).label}” in the project details. Private hides the button and shows “Private ${
                  ['github', 'gitlab'].includes(getSourceLink(form.githubUrl).kind) ? 'repo' : 'file'
                }” instead.`
              : 'Optional. A GitHub repo for code, or a Figma file for design. The button and its icon follow the link.'
          }
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              className={`${adminInput} sm:flex-1`}
              value={form.githubUrl}
              onChange={(event) => updateForm('githubUrl', event.target.value)}
              placeholder="https://github.com/... or https://figma.com/..."
            />
            <label className="flex shrink-0 items-center gap-2 text-sm font-semibold text-white">
              <input
                className={adminCheckbox.replace('mt-1 ', '')}
                type="checkbox"
                checked={form.repoPrivate}
                onChange={(event) => updateForm('repoPrivate', event.target.checked)}
              />
              Private
            </label>
          </div>
        </AdminFieldRow>

        <AdminFieldRow
          label="Visibility"
          hint="Published projects appear on the public site."
        >
          <label className="flex items-start gap-3 text-sm font-semibold text-white">
            <input
              className={adminCheckbox}
              type="checkbox"
              checked={form.isPublished}
              onChange={(event) => updateForm('isPublished', event.target.checked)}
            />
            Published
          </label>
        </AdminFieldRow>

        {(error || message) && (
          <div className="space-y-2 border-b border-white/[0.06] px-3.5 py-3.5 sm:px-5 sm:py-4">
            {error && <p className={adminAlert.error}>{error}</p>}
            {message && <p className={adminAlert.success}>{message}</p>}
          </div>
        )}

        <div className={adminPanelFooter}>
          <button
            type="button"
            onClick={resetForm}
            className={`${adminButton.secondary} mr-auto gap-2`}
          >
            <ClearIcon />
            <span>Clear all</span>
          </button>
          <button
            type="submit"
            disabled={saving || uploadingImage}
            className={`${adminButton.primary} gap-2`}
          >
            {editingId ? <SaveIcon /> : <PlusIcon />}
            <span>{saving ? 'Saving...' : editingId ? 'Save work' : 'Create work'}</span>
          </button>
        </div>
      </form>

      <section className={adminPanel}>
        <div className={adminPanelHeader}>
          <h2 className="text-lg font-bold text-white">Works</h2>
          <p className="mt-1 text-sm font-semibold text-neutral-500">
            Edit, remove, or drag to reorder projects.
          </p>
        </div>
        {(orderError || orderMessage) && (
          <div className="space-y-2 border-b border-white/[0.06] px-3.5 py-3.5 sm:px-5 sm:py-4">
            {orderError && <p className={adminAlert.error}>{orderError}</p>}
            {orderMessage && <p className={adminAlert.success}>{orderMessage}</p>}
          </div>
        )}
        {loading ? (
          <p className="px-4 py-5 text-sm font-semibold text-neutral-400 sm:px-5">
            Loading works...
          </p>
        ) : works.length === 0 ? (
          <p className="px-4 py-5 text-sm font-semibold text-neutral-400 sm:px-5">
            No works have been created yet.
          </p>
        ) : (
          <>
            <div ref={worksListRef}>
              {works.map((work) => {
                const isDragging = draggingKey === work.id;

                return (
                  <article
                    key={work.id}
                    data-sortable-key={work.id}
                    className={`border-b border-white/[0.06] px-3.5 py-3.5 transition-colors duration-150 last:border-b-0 sm:px-5 sm:py-4 ${
                      isDragging ? 'bg-white/[0.035]' : 'hover:bg-white/[0.026]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                        <AdminDragHandle
                          label={`Reorder ${work.translations?.en?.projectName || work.id}. Drag, or press the up and down arrow keys.`}
                          onPointerDown={(event) => startDrag(event, work.id)}
                          onKeyDown={(event) =>
                            handleWorkDragKeyDown(event, work.id)
                          }
                        />
                        {work.projectImage && (
                          <img
                            className="h-16 w-24 shrink-0 rounded-md border border-white/[0.10] bg-black/35 object-cover p-0.5"
                            src={getImagePreviewSource(work.projectImage)}
                            alt=""
                          />
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-white">
                            {work.translations?.en?.projectName || work.id}
                          </h3>
                          <p className="mt-1 text-sm text-neutral-400">
                            {work.usedTech || 'No tech stack'}
                          </p>
                          <p className="mt-1 text-xs text-neutral-500">
                            {getWorkCategoryLabel(work.workCategory)} /{' '}
                            {work.isPublished ? 'Published' : 'Draft'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(work)}
                          className={adminIconButton.secondary}
                          aria-label="Edit work"
                          title="Edit work"
                        >
                          <EditIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(work)}
                          className={adminIconButton.danger}
                          aria-label="Delete work"
                          title="Delete work"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className={adminPanelFooter}>
              <span className="mr-auto text-xs font-semibold leading-5 text-neutral-500">
                {orderDirty
                  ? 'Unsaved order changes.'
                  : 'Drag a handle to reorder.'}
              </span>
              <button
                type="button"
                onClick={saveOrder}
                disabled={!orderDirty || savingOrder}
                className={`${adminButton.primary} gap-2`}
              >
                <SaveIcon />
                <span>{savingOrder ? 'Saving order...' : 'Save order'}</span>
              </button>
            </div>
          </>
        )}
      </section>

      {studioOpen && (
        <ShowcaseStudio
          projectName={form.projectNameEn}
          description={form.descriptionEn}
          previewUrl={form.projectPreview}
          onClose={() => setStudioOpen(false)}
          onPageInfo={(info) => {
            // Fill the English name/description only when they are still empty.
            setForm((current) => ({
              ...current,
              projectNameEn: current.projectNameEn.trim() ? current.projectNameEn : info.name,
              descriptionEn: current.descriptionEn.trim() ? current.descriptionEn : info.description,
            }));
          }}
          onUseCover={(url) => {
            updateForm('projectImage', url);
            setStudioOpen(false);
            setError('');
            setMessage('Cover uploaded. Save the work to publish it.');
          }}
        />
      )}
    </div>
  );
}
