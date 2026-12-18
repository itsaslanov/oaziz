'use client';

import { useEffect, useState } from 'react';
import { adminFetch } from './adminApi';
import {
  ClearIcon,
  ExternalLinkIcon,
  PlusIcon,
  SaveIcon,
  TrashIcon,
} from './AdminActionIcons';
import AdminDataLoader from './AdminDataLoader';
import AdminDragHandle from './AdminDragHandle';
import AdminFieldRow from './AdminFieldRow';
import {
  buildSocialUrl,
  detectSocialPlatform,
  getSocialPlatformConfig,
  normalizeSocialUsername,
} from '@/app/utils/socialProfiles';
import {
  reorderByKey,
  reorderByOffset,
  withSortOrder,
} from '@/app/utils/sortableOrder';
import useSortableList from './useSortableList';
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

const ACCEPTED_RESUME_TYPES = 'application/pdf,.pdf';
const MAX_RESUME_SIZE = 10 * 1024 * 1024;
const DEFAULT_RESUME_PATH = '/azizbek-aslanov-resume.pdf';

let rowKeySeed = 0;

function nextRowKey() {
  rowKeySeed += 1;
  return `social-row-${rowKeySeed}`;
}

const socialRowKey = (row) => row.clientKey;

const EMPTY_PROFILE_FORM = {
  id: 'main',
  contactEmail: '',
  resumeUrl: '',
  fullNameEn: '',
  fullNameKo: '',
  headlineEn: '',
  headlineKo: '',
  aboutEn: '',
  aboutKo: '',
};

function profileToForm(profile) {
  const en = profile?.translations?.en || {};
  const ko = profile?.translations?.ko || {};

  return {
    id: profile?.id || 'main',
    contactEmail: profile?.contactEmail || '',
    resumeUrl: en.resumePdf || ko.resumePdf || '',
    fullNameEn: en.fullName || '',
    fullNameKo: ko.fullName || '',
    headlineEn: en.headline || '',
    headlineKo: ko.headline || '',
    aboutEn: en.about || '',
    aboutKo: ko.about || '',
  };
}

function socialsToRows(socials = []) {
  return socials.map((social) => {
    const nameEn = social.translations?.en?.name || '';
    const nameKo = social.translations?.ko?.name || '';
    const link = social.link || '';
    const platform = detectSocialPlatform({ nameEn, nameKo, link });

    return {
      clientKey: social.id || nextRowKey(),
      id: social.id || '',
      nameEn,
      nameKo,
      link,
      username: platform ? normalizeSocialUsername(link, platform) : '',
      isPublished: social.isPublished !== false,
    };
  });
}

function profileFormToPayload(form) {
  return {
    profileId: form.id || 'main',
    contactEmail: form.contactEmail.trim(),
    resumeUrl: form.resumeUrl.trim(),
    translations: {
      en: {
        fullName: form.fullNameEn,
        headline: form.headlineEn,
        about: form.aboutEn,
      },
      ko: {
        fullName: form.fullNameKo,
        headline: form.headlineKo,
        about: form.aboutKo,
      },
    },
  };
}

function socialRowsToPayload(rows) {
  const socials = rows.map((row) => {
    const platform = detectSocialPlatform(row);
    const link = platform
      ? buildSocialUrl(platform, row.username)
      : row.link.trim();

    return {
      id: row.id || undefined,
      link,
      isPublished: row.isPublished,
      translations: {
        en: { name: row.nameEn.trim() },
        ko: { name: row.nameKo.trim() || row.nameEn.trim() },
      },
    };
  });

  // The list order is the source of truth; the API still receives numeric
  // sortOrder values so existing databases stay compatible.
  return { socials: withSortOrder(socials) };
}

function safeHref(value) {
  const trimmed = String(value || '').trim();

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.href;
    }
  } catch {
    return '';
  }

  return '';
}

function SmallLabel({ children }) {
  return (
    <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-500">
      {children}
    </span>
  );
}

export default function AdminProfileManager() {
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState(EMPTY_PROFILE_FORM);
  const [socialRows, setSocialRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSocials, setSavingSocials] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [socialsError, setSocialsError] = useState('');
  const [socialsMessage, setSocialsMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadProfileData() {
      setLoading(true);

      try {
        const [profilePayload, socialsPayload] = await Promise.all([
          adminFetch('/api/admin/profile'),
          adminFetch('/api/admin/socials'),
        ]);

        if (cancelled) return;

        setProfile(profilePayload.profile || null);
        setProfileForm(profileToForm(profilePayload.profile));
        setSocialRows(socialsToRows(socialsPayload.socials || []));
      } catch (loadError) {
        if (cancelled) return;

        setProfileError(loadError.message);
        setSocialsError(loadError.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProfileData();

    return () => {
      cancelled = true;
    };
  }, []);

  const clearSocialsMessage = () => setSocialsMessage('');

  const moveSocialRow = (fromKey, toKey) => {
    setSocialRows((rows) => reorderByKey(rows, fromKey, toKey, socialRowKey));
    clearSocialsMessage();
  };

  // Hook call stays above the loading early return so hook order is stable.
  const {
    listRef: socialListRef,
    draggingKey: draggingSocialKey,
    startDrag: startSocialDrag,
  } = useSortableList(moveSocialRow);

  if (loading && !profile) {
    return <AdminDataLoader label="Loading profile..." />;
  }

  const updateProfileField = (field, value) => {
    setProfileForm((current) => ({
      ...current,
      [field]: value,
    }));
    setProfileMessage('');
  };

  const handleResetProfile = () => {
    setProfileForm(profileToForm(profile));
    setProfileError('');
    setProfileMessage('');
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError('');
    setProfileMessage('');

    try {
      const payload = await adminFetch('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profileFormToPayload(profileForm)),
      });
      const nextProfile = payload.profile || null;

      setProfile(nextProfile);
      setProfileForm(profileToForm(nextProfile));
      setProfileMessage('Profile saved.');
    } catch (saveError) {
      setProfileError(saveError.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    setProfileError('');
    setProfileMessage('');

    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');

    if (!isPdf) {
      setProfileError('Please choose a PDF file.');
      return;
    }

    if (file.size > MAX_RESUME_SIZE) {
      setProfileError('Resume PDF must be 10 MB or smaller.');
      return;
    }

    setUploadingResume(true);

    try {
      const uploadForm = new FormData();
      uploadForm.append('file', file);

      const payload = await adminFetch('/api/admin/upload-resume', {
        method: 'POST',
        body: uploadForm,
      });

      updateProfileField('resumeUrl', payload.url);
      setProfileMessage('Resume uploaded. Save profile to publish it.');
    } catch (uploadError) {
      setProfileError(uploadError.message);
    } finally {
      setUploadingResume(false);
    }
  };

  const updateSocialField = (clientKey, field, value) => {
    setSocialRows((rows) =>
      rows.map((row) => {
        if (row.clientKey !== clientKey) return row;

        const nextRow = { ...row, [field]: value };

        if ((field === 'nameEn' || field === 'nameKo') && !nextRow.username) {
          const platform = detectSocialPlatform(nextRow);
          if (platform) {
            nextRow.username = normalizeSocialUsername(nextRow.link, platform);
          }
        }

        return nextRow;
      })
    );
    setSocialsMessage('');
  };

  const moveSocialRowByOffset = (clientKey, offset) => {
    setSocialRows((rows) =>
      reorderByOffset(rows, clientKey, offset, socialRowKey)
    );
    clearSocialsMessage();
  };

  const handleSocialDragStart = (event, clientKey) => {
    clearSocialsMessage();
    startSocialDrag(event, clientKey);
  };

  const handleSocialDragKeyDown = (event, clientKey) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

    event.preventDefault();
    moveSocialRowByOffset(clientKey, event.key === 'ArrowUp' ? -1 : 1);
  };

  const handleAddSocial = () => {
    setSocialRows((rows) => [
      ...rows,
      {
        clientKey: nextRowKey(),
        id: '',
        nameEn: '',
        nameKo: '',
        link: '',
        username: '',
        isPublished: true,
      },
    ]);
    setSocialsError('');
    setSocialsMessage('');
  };

  const handleRemoveSocial = (clientKey) => {
    setSocialRows((rows) => rows.filter((row) => row.clientKey !== clientKey));
    setSocialsError('');
    setSocialsMessage('');
  };

  const handleSocialsSubmit = async (event) => {
    event.preventDefault();
    setSavingSocials(true);
    setSocialsError('');
    setSocialsMessage('');

    try {
      const payload = await adminFetch('/api/admin/socials', {
        method: 'PUT',
        body: JSON.stringify(socialRowsToPayload(socialRows)),
      });

      setSocialRows(socialsToRows(payload.socials || []));
      setSocialsMessage('Social links saved.');
    } catch (saveError) {
      setSocialsError(saveError.message);
    } finally {
      setSavingSocials(false);
    }
  };

  const resumePreview = safeHref(profileForm.resumeUrl);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)] lg:items-start lg:gap-6">
      <form onSubmit={handleProfileSubmit} className={adminPanel}>
        <div className={adminPanelHeader}>
          <h2 className="text-lg font-bold text-white">Profile &amp; resume</h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-neutral-500">
            These details power the hero section, the contact button, the footer
            and the resume download.
          </p>
        </div>

        <AdminFieldRow
          label="Contact email"
          hint="Used by the Get in touch button and the footer email link. Leave empty to keep the built-in address."
        >
          <input
            className={adminInput}
            type="email"
            value={profileForm.contactEmail}
            onChange={(event) => updateProfileField('contactEmail', event.target.value)}
            placeholder="its.aslanov@gmail.com"
          />
        </AdminFieldRow>

        <AdminFieldRow label="Full name">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              value={profileForm.fullNameEn}
              onChange={(event) => updateProfileField('fullNameEn', event.target.value)}
              placeholder="English"
              required
            />
            <input
              className={adminInput}
              value={profileForm.fullNameKo}
              onChange={(event) => updateProfileField('fullNameKo', event.target.value)}
              placeholder="Korean (optional)"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow label="Headline" hint="Separate two roles with “&” and they rotate in the hero, e.g. “Developer & Designer”.">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={adminInput}
              value={profileForm.headlineEn}
              onChange={(event) => updateProfileField('headlineEn', event.target.value)}
              placeholder="English"
              required
            />
            <input
              className={adminInput}
              value={profileForm.headlineKo}
              onChange={(event) => updateProfileField('headlineKo', event.target.value)}
              placeholder="Korean (optional)"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow label="About" hint="Korean text falls back to English when left empty.">
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              className={adminTextarea}
              value={profileForm.aboutEn}
              onChange={(event) => updateProfileField('aboutEn', event.target.value)}
              placeholder="English bio"
              required
            />
            <textarea
              className={adminTextarea}
              value={profileForm.aboutKo}
              onChange={(event) => updateProfileField('aboutKo', event.target.value)}
              placeholder="Korean bio (optional)"
            />
          </div>
        </AdminFieldRow>

        <AdminFieldRow
          label="Resume PDF"
          hint="Upload a PDF (up to 10 MB) or paste a link. Used for both languages. Leave empty and save to hide the resume button."
        >
          <div className="grid gap-3">
            <input
              className={adminInput}
              value={profileForm.resumeUrl}
              onChange={(event) => updateProfileField('resumeUrl', event.target.value)}
              placeholder={`https://.../resume.pdf or ${DEFAULT_RESUME_PATH}`}
            />

            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`${adminButton.secondary} ${
                  uploadingResume ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                {uploadingResume ? 'Uploading...' : 'Upload PDF'}
                <input
                  className="sr-only"
                  type="file"
                  accept={ACCEPTED_RESUME_TYPES}
                  disabled={uploadingResume}
                  onChange={handleResumeUpload}
                />
              </label>

              {resumePreview && (
                <a
                  href={resumePreview}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${adminButton.secondary} gap-1.5`}
                >
                  Open PDF
                  <ExternalLinkIcon className="size-3.5" />
                </a>
              )}

              {profileForm.resumeUrl && (
                <button
                  type="button"
                  disabled={uploadingResume}
                  onClick={() => updateProfileField('resumeUrl', '')}
                  className={adminButton.ghost}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </AdminFieldRow>

        {(profileError || profileMessage) && (
          <div className="space-y-2 border-b border-white/[0.06] px-3.5 py-3.5 sm:px-5 sm:py-4">
            {profileError && <p className={adminAlert.error}>{profileError}</p>}
            {profileMessage && <p className={adminAlert.success}>{profileMessage}</p>}
          </div>
        )}

        <div className={adminPanelFooter}>
          <button
            type="button"
            onClick={handleResetProfile}
            className={`${adminButton.secondary} mr-auto gap-2`}
          >
            <ClearIcon />
            <span>Reset</span>
          </button>
          <button
            type="submit"
            disabled={savingProfile || uploadingResume}
            className={`${adminButton.primary} gap-2`}
          >
            <SaveIcon />
            <span>{savingProfile ? 'Saving...' : 'Save profile'}</span>
          </button>
        </div>
      </form>

      <form onSubmit={handleSocialsSubmit} className={adminPanel}>
        <div className={adminPanelHeader}>
          <h2 className="text-lg font-bold text-white">Social links</h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-neutral-500">
            Shown in the hero and footer. The first three published links appear
            next to the hero buttons; unpublish a link to hide it without
            deleting it. Drag the handle to change the order. For GitHub,
            LinkedIn and Instagram, enter only the username — the full profile
            link is built automatically.
          </p>
        </div>

        {socialRows.length === 0 ? (
          <p className="px-4 py-6 text-sm font-semibold text-neutral-500 sm:px-5">
            No social links yet. Add one below to show it on the site.
          </p>
        ) : (
          <div ref={socialListRef}>
            {socialRows.map((row, index) => {
              const platform = detectSocialPlatform(row);
              const platformConfig = getSocialPlatformConfig(platform);
              const isDragging = draggingSocialKey === row.clientKey;

              return (
                <div
                  key={row.clientKey}
                  data-sortable-key={row.clientKey}
                  className={`border-b border-white/[0.06] px-3.5 py-4 transition-colors duration-150 last:border-b-0 sm:px-5 ${
                    isDragging ? 'bg-white/[0.035]' : ''
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <AdminDragHandle
                        label={`Reorder ${row.nameEn || `link ${index + 1}`}. Drag, or press the up and down arrow keys.`}
                        onPointerDown={(event) =>
                          handleSocialDragStart(event, row.clientKey)
                        }
                        onKeyDown={(event) =>
                          handleSocialDragKeyDown(event, row.clientKey)
                        }
                      />
                      <p className="truncate text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
                        Link {index + 1}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-2 text-xs font-bold text-neutral-300">
                        <input
                          className={adminCheckbox.replace('mt-1 ', '')}
                          type="checkbox"
                          checked={row.isPublished}
                          onChange={(event) =>
                            updateSocialField(row.clientKey, 'isPublished', event.target.checked)
                          }
                        />
                        Published
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveSocial(row.clientKey)}
                        className={adminIconButton.danger}
                        aria-label={`Remove ${row.nameEn || `link ${index + 1}`}`}
                        title="Remove link"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <SmallLabel>Name (English)</SmallLabel>
                      <input
                        className={adminInput}
                        value={row.nameEn}
                        onChange={(event) =>
                          updateSocialField(row.clientKey, 'nameEn', event.target.value)
                        }
                        placeholder="GitHub"
                        required
                      />
                    </label>
                    <label className="block">
                      <SmallLabel>Name (Korean)</SmallLabel>
                      <input
                        className={adminInput}
                        value={row.nameKo}
                        onChange={(event) =>
                          updateSocialField(row.clientKey, 'nameKo', event.target.value)
                        }
                        placeholder="깃허브"
                      />
                    </label>
                  </div>

                  <div className="mt-3">
                    {platformConfig ? (
                      <label className="block">
                        <SmallLabel>Username</SmallLabel>
                        <input
                          className={adminInput}
                          value={row.username}
                          onChange={(event) =>
                            updateSocialField(row.clientKey, 'username', event.target.value)
                          }
                          placeholder={platformConfig.example}
                          autoCapitalize="off"
                          spellCheck={false}
                          required
                        />
                      </label>
                    ) : (
                      <label className="block">
                        <SmallLabel>Link URL</SmallLabel>
                        <input
                          className={adminInput}
                          value={row.link}
                          onChange={(event) =>
                            updateSocialField(row.clientKey, 'link', event.target.value)
                          }
                          placeholder="https://github.com/username"
                          required
                        />
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {(socialsError || socialsMessage) && (
          <div className="space-y-2 border-b border-white/[0.06] px-3.5 py-3.5 sm:px-5 sm:py-4">
            {socialsError && <p className={adminAlert.error}>{socialsError}</p>}
            {socialsMessage && <p className={adminAlert.success}>{socialsMessage}</p>}
          </div>
        )}

        <div className={adminPanelFooter}>
          <button
            type="button"
            onClick={handleAddSocial}
            className={`${adminButton.secondary} mr-auto gap-2`}
          >
            <PlusIcon />
            <span>Add link</span>
          </button>
          <button
            type="submit"
            disabled={savingSocials}
            className={`${adminButton.primary} gap-2`}
          >
            <SaveIcon />
            <span>{savingSocials ? 'Saving...' : 'Save links'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
