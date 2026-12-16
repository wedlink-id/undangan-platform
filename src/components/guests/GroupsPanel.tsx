'use client';

import { useState, useTransition } from 'react';
import { getTranslator } from '@/lib/i18n';
import { deleteGroupAction, saveGroupOverrideAction } from '@/features/guests/manage-actions';
import { createGroupAction } from '@/features/guests/manage-actions';
import { Labeled, TextInput, Toggle } from '@/components/editor/fields';
import { Alert, Card } from '@/components/ui/card';
import type { GuestDTO, GuestGroupDTO, InvitationDTO } from '@/types/dto';
import type { ContentOverride } from '@/types/section-data';

const t = getTranslator('id');

export function GroupsPanel({
  invitation,
  groups,
  guests,
  onChanged,
}: {
  invitation: InvitationDTO;
  groups: GuestGroupDTO[];
  guests: GuestDTO[];
  onChanged: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [coverLabel, setCoverLabel] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [lang, setLang] = useState<'id' | 'en' | ''>('');
  const [hiddenSections, setHiddenSections] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [creating, startCreate] = useTransition();
  const [name, setName] = useState('');

  const countFor = (groupId: string): number =>
    guests.filter((guest) => guest.groupId === groupId).length;

  const startEdit = (group: GuestGroupDTO): void => {
    setEditingId(group.id);
    setCoverLabel(group.contentOverride.cover?.label ?? '');
    setSelectedEvents((group.contentOverride.events ?? []).map((event) => event.key));
    setLang(group.contentOverride.lang ?? '');
    setHiddenSections(
      Object.entries(group.contentOverride.sectionVisible ?? {})
        .filter(([, visible]) => visible === false)
        .map(([key]) => key),
    );
    setMessage(null);
  };

  const save = async (group: GuestGroupDTO): Promise<void> => {
    setBusy(true);
    setMessage(null);
    const override: ContentOverride = {};
    if (coverLabel.trim()) override.cover = { label: coverLabel.trim() };
    if (selectedEvents.length > 0) {
      override.events = invitation.content.events
        .filter((event) => selectedEvents.includes(event.key))
        .map((event) => ({ ...event }));
    }
    if (lang) override.lang = lang;
    if (hiddenSections.length > 0) {
      override.sectionVisible = Object.fromEntries(
        hiddenSections.map((key) => [key, false] as const),
      );
    }
    const result = await saveGroupOverrideAction({
      invitationId: invitation.id,
      groupId: group.id,
      name: group.name,
      contentOverride: override,
    });
    setBusy(false);
    setMessage(result.message ?? null);
    if (result.status === 'success') {
      setEditingId(null);
      onChanged();
    }
  };

  return (
    <Card className="space-y-3" data-testid="groups-panel">
      <div>
        <h2 className="text-sm font-semibold">{t('dash.groups.title')}</h2>
        <p className="text-muted text-xs">
          Versi per grup mengganti isi untuk anggota grup (mis. acara khusus keluarga). Fitur ini
          mengikuti paket; override disimpan di server.
        </p>
      </div>

      {message ? (
        <Alert tone={message.includes('disimpan') ? 'success' : 'error'} className="text-xs">
          {message}
        </Alert>
      ) : null}

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          startCreate(async () => {
            const result = await createGroupAction({ status: 'idle' }, formData);
            setMessage(result.message ?? null);
            if (result.status === 'success') {
              setName('');
              onChanged();
            }
          });
        }}
      >
        <input type="hidden" name="invitationId" value={invitation.id} />
        <Labeled label="Nama grup baru" htmlFor="new-group-name">
          <TextInput
            id="new-group-name"
            name="name"
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Keluarga / Teman Kantor"
            data-testid="new-group-name"
          />
        </Labeled>
        <button
          type="submit"
          data-testid="create-group"
          className="inline-flex min-h-11 items-center rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold"
        >
          {creating ? 'Membuat…' : '+ Buat grup'}
        </button>
      </form>

      <ul className="space-y-2">
        {groups.length === 0 ? (
          <li className="text-muted text-xs">{t('dash.groups.empty')}</li>
        ) : null}
        {groups.map((group) => (
          <li key={group.id} className="rounded-xl border border-black/5 bg-white/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold">{group.name}</p>
                <p className="text-muted text-[0.65rem]">{countFor(group.id)} tamu</p>
              </div>
              <div className="flex gap-2 text-[0.7rem]">
                <button
                  type="button"
                  onClick={() => startEdit(group)}
                  data-testid={`edit-group-${group.name}`}
                  className="inline-flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-3"
                >
                  {t('dash.groups.editVersion')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const result = await deleteGroupAction(invitation.id, group.id);
                    setMessage(result.message ?? null);
                    onChanged();
                  }}
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-red-600"
                >
                  {t('dash.groups.delete')}
                </button>
              </div>
            </div>

            {editingId === group.id ? (
              <div
                className="mt-3 space-y-2 border-t border-black/5 pt-2"
                data-testid="group-override-editor"
              >
                <Labeled label="Label cover khusus grup" htmlFor={`group-cover-${group.id}`}>
                  <TextInput
                    id={`group-cover-${group.id}`}
                    value={coverLabel}
                    maxLength={60}
                    onChange={(event) => setCoverLabel(event.target.value)}
                  />
                </Labeled>

                <p className="text-xs font-medium">{t('dash.groups.events')}</p>
                {invitation.content.events.length === 0 ? (
                  <p className="text-muted text-[0.7rem]">{t('dash.groups.eventsEmpty')}</p>
                ) : (
                  <ul className="space-y-1">
                    {invitation.content.events.map((event) => (
                      <li key={event.key}>
                        <Toggle
                          id={`group-event-${group.id}-${event.key}`}
                          label={`${event.title || event.key}${event.date ? ` · ${event.date}` : ''}`}
                          checked={selectedEvents.includes(event.key)}
                          onChange={(next) =>
                            setSelectedEvents((current) =>
                              next
                                ? [...current, event.key]
                                : current.filter((key) => key !== event.key),
                            )
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}

                <Labeled label="Bahasa untuk grup ini" htmlFor={`group-lang-${group.id}`}>
                  <select
                    id={`group-lang-${group.id}`}
                    value={lang}
                    onChange={(event) => setLang(event.target.value as 'id' | 'en' | '')}
                    data-testid={`group-lang-${group.name}`}
                    className="min-h-11 rounded-xl border border-black/10 bg-white px-3 text-sm"
                  >
                    <option value="">
                      Ikuti undangan ({invitation.lang === 'en' ? 'EN' : 'ID'})
                    </option>
                    <option value="id">{t('dash.groups.langId')}</option>
                    <option value="en">English</option>
                  </select>
                </Labeled>

                <p className="text-xs font-medium">{t('dash.groups.hiddenSections')}</p>
                <ul className="grid grid-cols-2 gap-1">
                  {invitation.sectionOrder.map((key) => (
                    <li key={key}>
                      <Toggle
                        id={`group-section-${group.id}-${key}`}
                        label={key}
                        checked={hiddenSections.includes(key)}
                        onChange={(next) =>
                          setHiddenSections((current) =>
                            next ? [...current, key] : current.filter((item) => item !== key),
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>

                {(() => {
                  const firstGuest = guests.find((guest) => guest.groupId === group.id);
                  return firstGuest ? (
                    <a
                      href={`/${invitation.slug}/${firstGuest.code}`}
                      target="_blank"
                      rel="noreferrer"
                      data-testid={`preview-group-${group.name}`}
                      className="text-primary inline-flex min-h-11 items-center text-[0.7rem] underline underline-offset-4"
                    >
                      Pratinjau versi grup ini (lewat {firstGuest.name})
                    </a>
                  ) : (
                    <p className="text-muted text-[0.68rem]">{t('dash.groups.previewEmpty')}</p>
                  );
                })()}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void save(group)}
                    data-testid="save-group-override"
                    className="inline-flex min-h-11 items-center rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {busy ? 'Menyimpan…' : 'Simpan versi grup'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}
