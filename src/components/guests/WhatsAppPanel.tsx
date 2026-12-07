'use client';

import { Card } from '@/components/ui/card';
import { buildWaLink, guestLink, renderWaTemplate, WA_VARIABLES } from '@/lib/guests/whatsapp';
import { displayPhone } from '@/lib/guests/phone';
import type { GuestDTO, InvitationDTO } from '@/types/dto';

export function WhatsAppPanel({
  invitation,
  guests,
  publicBaseUrl,
  template,
  onTemplateChange,
}: {
  invitation: InvitationDTO;
  guests: GuestDTO[];
  publicBaseUrl: string;
  template: string;
  onTemplateChange: (next: string) => void;
}) {
  const vars = (guest: GuestDTO): Record<string, string> => ({
    salutation: guest.salutation || 'Bapak/Ibu/Saudara/i',
    nama: guest.name,
    couple: `${invitation.content.couple.bride.name} & ${invitation.content.couple.groom.name}`,
    tanggal: invitation.content.events[0]?.date ?? '',
    lokasi: invitation.content.events[0]?.venue ?? '',
    link: guestLink(publicBaseUrl, invitation.slug, guest.code),
  });

  const withPhone = guests.filter((guest) => guest.phone);

  return (
    <Card className="space-y-3" data-testid="wa-panel">
      <div>
        <h2 className="text-sm font-semibold">Template pesan WhatsApp</h2>
        <p className="text-muted text-xs">
          Gunakan variabel {WA_VARIABLES.join(', ')}. Nomor 08xx otomatis menjadi 628xx.
        </p>
      </div>

      <textarea
        value={template}
        onChange={(event) => onTemplateChange(event.target.value)}
        rows={9}
        aria-label="Template WhatsApp"
        data-testid="wa-template"
        className="w-full rounded-xl border border-black/10 bg-white p-3 font-mono text-[0.7rem] leading-relaxed"
      />

      <div className="flex flex-wrap gap-1">
        {WA_VARIABLES.map((variable) => (
          <button
            key={variable}
            type="button"
            onClick={() => onTemplateChange(`${template}${variable}`)}
            className="rounded-lg bg-black/[0.05] px-2 py-1 font-mono text-[0.65rem]"
          >
            {variable}
          </button>
        ))}
      </div>

      {guests[0] ? (
        <div>
          <p className="text-xs font-semibold">Pratinjau untuk {guests[0].name}</p>
          <pre
            data-testid="wa-preview"
            className="text-muted mt-1 max-h-40 overflow-auto rounded-xl bg-black/[0.03] p-2 text-[0.68rem] whitespace-pre-wrap"
          >
            {renderWaTemplate(template, vars(guests[0]))}
          </pre>
        </div>
      ) : null}

      <div className="space-y-1">
        <p className="text-xs font-semibold">Kirim ke tamu ({withPhone.length} punya nomor)</p>
        <ul className="max-h-64 space-y-1 overflow-auto">
          {withPhone.slice(0, 50).map((guest) => {
            const link = buildWaLink(guest.phone, renderWaTemplate(template, vars(guest)));
            return (
              <li
                key={guest.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-black/5 bg-white/70 px-2 py-1 text-[0.7rem]"
              >
                <span className="min-w-0 truncate">
                  {guest.name} · {displayPhone(guest.phone)}
                </span>
                {link ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-emerald-600 px-2 py-1 text-white"
                  >
                    Kirim
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
        {withPhone.length === 0 ? (
          <p className="text-muted text-[0.7rem]">
            Tambahkan nomor WhatsApp pada tamu untuk mengirim.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
