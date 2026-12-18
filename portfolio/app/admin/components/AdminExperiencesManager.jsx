'use client';

import { useEffect, useState } from 'react';
import { adminFetch } from './adminApi';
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

const emptyExperience = {
  id: '',
  titleEn: '',
  descriptionEn: '',
  titleKo: '',
  descriptionKo: '',
  company: '',
  periodStart: '',
  periodEnd: '',
  isPublished: true,
};

function experienceToForm(experience) {
  return {
    id: experience.id,
    titleEn: experience.translations?.en?.title || '',
    descriptionEn: experience.translations?.en?.description || '',
    titleKo: experience.translations?.ko?.title || '',
    descriptionKo: experience.translations?.ko?.description || '',
    company: experience.company || '',
    periodStart: experience.periodStart || '',
    periodEnd: experience.periodEnd || '',
    isPublished: Boolean(experience.isPublished),
  };
}

function formToPayload(form, sortOrder) {
  return {
    id: form.id || undefined,
    company: form.company,
    periodStart: form.periodStart,
    periodEnd: form.periodEnd || null,
    sortOrder,
    isPublished: form.isPublished,
    translations: {
      en: {
        title: form.titleEn,
        description: form.descriptionEn,
      },
      ko: {
        title: form.titleKo || form.titleEn,
        description: form.descriptionKo || form.descriptionEn,
      },
    },
  };
}

function experienceToOrderPayload(experience) {
  return {
    id: experience.id,
    company: experience.company,
    periodStart: experience.periodStart,
    periodEnd: experience.periodEnd || null,
    sortOrder: experience.sortOrder,
    isPublished: Boolean(experience.isPublished),
    translations: {
      en: {
        title: experience.translations?.en?.title || '',
        description: experience.translations?.en?.description || '',
      },
      ko: {
        title:
          experience.translations?.ko?.title ||
          experience.translations?.en?.title ||
          '',
        description:
          experience.translations?.ko?.description ||
          experience.translations?.en?.description ||
          '',
      },
    },
  };
}

export default function AdminExperiencesManager() {
  const [experiences, setExperiences] = useState([]);
  const [form, setForm] = useState(emptyExperience);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const loadExperiences = async () => {
    setLoading(true);
    setError('');

    try {
      const payload = await adminFetch('/api/admin/experiences');
      setExperiences(payload.experiences || []);
      setOrderDirty(false);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExperiences();
  }, []);

  const moveExperience = (fromKey, targetKey) => {
    setExperiences((rows) => {
      const next = reorderByKey(rows, fromKey, targetKey);
      return next === rows ? rows : next;
    });
    setOrderDirty(true);
    setOrderMessage('');
    setOrderError('');
  };

  const handleExperienceDragKeyDown = (event, experienceId) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

    event.preventDefault();
    const offset = event.key === 'ArrowUp' ? -1 : 1;
    const next = reorderByOffset(experiences, experienceId, offset);

    if (next === experiences) return;

    setExperiences(next);
    setOrderDirty(true);
    setOrderMessage('');
    setOrderError('');
  };

  const {
    listRef: experiencesListRef,
    draggingKey,
    startDrag,
  } = useSortableList(moveExperience);

  const persistOrder = async () => {
    const ordered = withSortOrder(experiences);

    await Promise.all(
      ordered.map((experience) =>
        adminFetch(`/api/admin/experiences/${encodeURIComponent(experience.id)}`, {
          method: 'PATCH',
          body: JSON.stringify(experienceToOrderPayload(experience)),
        })
      )
    );

    setExperiences(ordered);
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
      await loadExperiences();
    } finally {
      setSavingOrder(false);
    }
  };

  if (loading && experiences.length === 0) {
    return <AdminDataLoader label="Loading experiences..." />;
  }

  const resetForm = () => {
    setEditingId('');
    setForm(emptyExperience);
  };

  const handleEdit = (experience) => {
    setEditingId(experience.id);
    setForm(experienceToForm(experience));
    setMessage('');
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const orderedExperiences = orderDirty ? await persistOrder() : experiences;

      const path = editingId
        ? `/api/admin/experiences/${encodeURIComponent(editingId)}`
        : '/api/admin/experiences';
      const method = editingId ? 'PATCH' : 'POST';
      const existing = editingId
        ? orderedExperiences.find((experience) => experience.id === editingId)
        : null;
      const sortOrder =
        existing?.sortOrder ?? nextSortOrder(orderedExperiences);

      await adminFetch(path, {
        method,
        body: JSON.stringify(formToPayload(form, sortOrder)),
      });

      setMessage(editingId ? 'Experience updated.' : 'Experience created.');
      setOrderMessage('');
      setOrderError('');
      resetForm();
      await loadExperiences();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (experience) => {
    const confirmed = window.confirm(`Delete "${experience.translations?.en?.title || experience.id}"?`);

    if (!confirmed) return;

    setError('');
    setMessage('');

    try {
      if (orderDirty) {
        await persistOrder();
      }

      await adminFetch(`/api/admin/experiences/${encodeURIComponent(experience.id)}`, {
        method: 'DELETE',
      });

      setMessage('Experience deleted.');
      setOrderMessage('');
      setOrderError('');
      if (editingId === experience.id) resetForm();
      await loadExperiences();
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
                {editingId ? 'Edit experience' : 'New experience'}
              </h2>
              <p className="mt-1 text-sm font-semibold leading-6 text-neutral-500">
                Manage timeline entries and localized descriptions.
              </p>
            </div>
            <span className="rounded-full border border-white/[0.10] bg-white/[0.045] px-3 py-1 text-xs font-bold text-neutral-400">
              {editingId ? 'Editing' : 'Creating'}
            </span>
          </div>
        </div>

        <AdminFieldRow label="Title">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              value={form.titleEn}
              onChange={(event) => updateForm('titleEn', event.target.value)}
              placeholder="English"
              required
            />
            <input
              className={adminInput}
              value={form.titleKo}
              onChange={(event) => updateForm('titleKo', event.target.value)}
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

        <AdminFieldRow label="Company">
          <input
            className={adminInput}
            value={form.company}
            onChange={(event) => updateForm('company', event.target.value)}
            placeholder="Company name"
            required
          />
        </AdminFieldRow>

        <AdminFieldRow
          label="Period"
          hint="Leave end date empty for current or ongoing roles."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              type="date"
              value={form.periodStart}
              onChange={(event) => updateForm('periodStart', event.target.value)}
              required
            />
            <input
              className={adminInput}
              type="date"
              value={form.periodEnd || ''}
              onChange={(event) => updateForm('periodEnd', event.target.value)}
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow
          label="Visibility"
          hint="Published experiences appear on the public site."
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
            disabled={saving}
            className={`${adminButton.primary} gap-2`}
          >
            {editingId ? <SaveIcon /> : <PlusIcon />}
            <span>
              {saving ? 'Saving...' : editingId ? 'Save experience' : 'Create experience'}
            </span>
          </button>
        </div>
      </form>

      <section className={adminPanel}>
        <div className={adminPanelHeader}>
          <h2 className="text-lg font-bold text-white">Experiences</h2>
          <p className="mt-1 text-sm font-semibold text-neutral-500">
            Edit, remove, or drag to reorder entries.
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
            Loading experiences...
          </p>
        ) : experiences.length === 0 ? (
          <p className="px-4 py-5 text-sm font-semibold text-neutral-400 sm:px-5">
            No experiences have been created yet.
          </p>
        ) : (
          <>
            <div ref={experiencesListRef}>
              {experiences.map((experience) => {
                const isDragging = draggingKey === experience.id;

                return (
                  <article
                    key={experience.id}
                    data-sortable-key={experience.id}
                    className={`border-b border-white/[0.06] px-3.5 py-3.5 transition-colors duration-150 last:border-b-0 sm:px-5 sm:py-4 ${
                      isDragging ? 'bg-white/[0.035]' : 'hover:bg-white/[0.026]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                        <AdminDragHandle
                          label={`Reorder ${experience.translations?.en?.title || experience.id}. Drag, or press the up and down arrow keys.`}
                          onPointerDown={(event) =>
                            startDrag(event, experience.id)
                          }
                          onKeyDown={(event) =>
                            handleExperienceDragKeyDown(event, experience.id)
                          }
                        />
                        <div className="min-w-0">
                          <h3 className="font-bold text-white">
                            {experience.translations?.en?.title || experience.id}
                          </h3>
                          <p className="mt-1 text-sm text-neutral-400">
                            {experience.company}
                          </p>
                          <p className="mt-1 text-xs text-neutral-500">
                            {experience.periodStart} to{' '}
                            {experience.periodEnd || 'present'} /{' '}
                            {experience.isPublished ? 'Published' : 'Draft'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(experience)}
                          className={adminIconButton.secondary}
                          aria-label="Edit experience"
                          title="Edit experience"
                        >
                          <EditIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(experience)}
                          className={adminIconButton.danger}
                          aria-label="Delete experience"
                          title="Delete experience"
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
    </div>
  );
}
