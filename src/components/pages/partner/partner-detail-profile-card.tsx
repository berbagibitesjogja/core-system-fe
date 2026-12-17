import * as React from "react";
import { MapPin, MessageCircle } from "lucide-react";
import { EntityIdentity } from "#/components/shared/entity-identity";
import { Badge } from "#/components/ui/badge";
import { getPartnerAvatarSrc } from "#/lib/avatars";
import { idPartner } from "#/locales";
import { formatPartnerNumber } from "./partner-data";
import { buildPartnerProfileContactItems } from "./partner-detail-data";
import type {
  PartnerDetailData,
  PartnerProfileContactItem,
} from "./partner-detail-data";

export interface PartnerDetailProfileCardProps {
  detail: PartnerDetailData;
}

const CONTACT_ICON_MAP: Record<
  PartnerProfileContactItem["id"],
  React.ComponentType<{ className?: string }>
> = {
  email: MessageCircle,
  phone: MessageCircle,
  address: MapPin,
};

/**
 * PartnerDetailProfileCard: Kartu profil donatur di sisi kanan halaman Detail Partner.
 * Gaya kartu & kotak ikon selaras dengan Ringkasan Donasi (Figma 123:5401) tanpa progress bar.
 */
export function PartnerDetailProfileCard({
  detail,
}: PartnerDetailProfileCardProps) {
  const contactItems = React.useMemo(
    () => buildPartnerProfileContactItems(detail),
    [detail],
  );

  const identitySubtitle =
    detail.totalActions === 0
      ? idPartner.detail.justRegistered
      : `${detail.type} · ${formatPartnerNumber(detail.totalActions)} ${idPartner.detail.actionsUnit}`;

  return (
    <aside
      aria-label={idPartner.detail.profileTitle}
      className="w-full xl:w-[380px] shrink-0 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs flex flex-col gap-4"
    >
      {/* Judul Kartu */}
      <h2 className="font-heading text-lg font-semibold leading-6 text-neutral-900">
        {idPartner.detail.profileTitle}
      </h2>

      {/* Identitas Utama Donatur */}
      <EntityIdentity
        entityType="partner"
        size="lg"
        name={detail.name}
        subtitle={identitySubtitle}
        avatarSrc={getPartnerAvatarSrc(detail)}
        badges={
          (detail.hidden || detail.hide_donations) && (
            <>
              {detail.hidden && (
                <Badge
                  tone="neutral"
                  styleVariant="soft"
                  className="text-[11px] leading-none px-1.5 py-0 h-5 font-normal"
                >
                  {idPartner.detail.hiddenBadge}
                </Badge>
              )}
              {detail.hide_donations && (
                <Badge
                  tone="accent"
                  styleVariant="soft"
                  className="text-[11px] leading-none px-1.5 py-0 h-5 font-normal"
                >
                  {idPartner.detail.privateDonationBadge}
                </Badge>
              )}
            </>
          )
        }
      />

      {/* Daftar Informasi Kontak & Alamat (Data-Driven) */}
      <div className="flex flex-col gap-4">
        {contactItems.map((item) => {
          const Icon = CONTACT_ICON_MAP[item.id];
          return (
            <div key={item.id} className="flex items-start gap-3">
              <div className="size-9 rounded-xl bg-bondi-50 text-brand flex items-center justify-center shrink-0">
                <Icon className="size-[18px]" />
              </div>

              <div className="min-w-0 flex-1 flex flex-col items-start">
                <p className="font-sans font-medium text-xs leading-4 text-neutral-500">
                  {item.label}
                </p>
                {!item.value ? (
                  <p className="font-sans font-medium text-sm leading-5 text-neutral-500">
                    {item.fallbackText}
                  </p>
                ) : item.href ? (
                  <a
                    href={item.href}
                    className="font-sans font-semibold text-sm leading-5 text-brand hover:text-brand-hover hover:underline break-all"
                  >
                    {item.value}
                  </a>
                ) : (
                  <p className="font-sans font-semibold text-sm leading-5 text-neutral-900 break-words">
                    {item.value}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Ringkasan Status Donasi, Volume Minuman & Jenis Makanan */}
      <div className="border-t border-neutral-100 pt-4 flex flex-col gap-3">
        <p className="font-sans text-xs font-semibold text-neutral-700">
          {idPartner.detail.statsBreakdownTitle}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            {
              id: "completed",
              label: idPartner.detail.completedActionsLabel,
              count: detail.completedDonations ?? 0,
              tone: "success" as const,
            },
            {
              id: "active",
              label: idPartner.detail.activeActionsLabel,
              count: detail.activeDonations ?? 0,
              tone: "brand" as const,
            },
            {
              id: "cancelled",
              label: idPartner.detail.cancelledActionsLabel,
              count: detail.cancelledDonations ?? 0,
              tone: "neutral" as const,
            },
          ].map((statusItem) => (
            <Badge
              key={statusItem.id}
              tone={statusItem.tone}
              styleVariant="soft"
              className="text-xs px-2 py-0.5"
            >
              {statusItem.label}: {formatPartnerNumber(statusItem.count)}
            </Badge>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          {[
            {
              id: "volume",
              label: idPartner.detail.volumeLabel,
              value: `${formatPartnerNumber(detail.totalVolumeLiters ?? 0)} ${idPartner.detail.volumeUnit}`,
            },
            {
              id: "food-items",
              label: idPartner.detail.foodItemsLabel,
              value: `${formatPartnerNumber(detail.totalFoodItems ?? 0)} ${idPartner.detail.foodItemsUnit}`,
            },
          ].map((metric) => (
            <div
              key={metric.id}
              className="rounded-xl border border-neutral-100 bg-neutral-50 px-3 py-2"
            >
              <p className="font-sans text-[11px] font-medium text-neutral-500">
                {metric.label}
              </p>
              <p className="font-sans text-sm font-semibold text-neutral-900 tabular-nums">
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
