import { createServerFn } from "@tanstack/react-start";
import { api } from "./api";
import { handleApiError } from "./errorService";
import { idPartner } from "#/locales";
import type { PartnerRecord } from "#/components/pages/partner/partner-data";
import type {
  PartnerDetailData,
  PartnerDonationRecord,
} from "#/components/pages/partner/partner-detail-data";

export interface SponsorStatsRecord {
  total_donations: number;
  completed_donations: number;
  active_donations: number;
  cancelled_donations: number;
  total_weight_kg: number;
  total_volume_liters: number;
  total_portions: number;
  total_food_items: number;
}

/**
 * Tipe data representasi sponsor/partner dari Backend API (core-system /api/v1/sponsors)
 */
export interface SponsorRecord {
  id: string;
  name: string;
  variant: "company" | "individual";
  address: string | null;
  email: string | null;
  phone: string | null;
  logo: string | null;
  hidden: boolean;
  hide_donations: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Tipe data representasi sponsor/partner yang aman dikirim ke browser client
 * (Atribut audit database created_at & updated_at ditahan di tingkat Server Function)
 */
export type SanitizedSponsorRecord = Omit<
  SponsorRecord,
  "created_at" | "updated_at"
>;

export interface SponsorListMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface SponsorListResponse {
  status: "success" | "error";
  message: string;
  data: SanitizedSponsorRecord[];
  meta: SponsorListMeta;
}

export interface SponsorDetailResponse {
  status: "success" | "error";
  message: string;
  data: SanitizedSponsorRecord;
}

export interface CreateSponsorPayload {
  name: string;
  variant: "company" | "individual";
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  logo?: string | null;
  hidden?: boolean;
  hide_donations?: boolean;
}

export interface CreateSponsorResponse {
  status: "success" | "error";
  message: string;
  data: SanitizedSponsorRecord;
}

export interface UpdateSponsorPayload {
  id: string;
  name?: string;
  variant?: "company" | "individual";
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  logo?: string | null;
  hidden?: boolean;
  hide_donations?: boolean;
}

export interface UpdateSponsorResponse {
  status: "success" | "error";
  message: string;
  data: SanitizedSponsorRecord;
}

export interface DeleteSponsorResponse {
  status: "success" | "error";
  message: string;
}

/**
 * Memformat tanggal ISO menjadi string tanggal ringkas (contoh: "18 Nov 2026")
 */
export function formatPartnerDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "-";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return "-";
  }
}

/**
 * Normalisasi format telepon untuk tampilan ramah pengguna
 */
export function formatPartnerPhone(phone: string | null): string {
  if (!phone) return "-";
  const cleaned = phone.replace(/\D/g, "");
  if (!cleaned) return phone;

  let normalized = cleaned;
  if (normalized.startsWith("628")) {
    normalized = "0" + normalized.slice(2);
  } else if (!normalized.startsWith("0") && !normalized.startsWith("62")) {
    normalized = "0" + normalized;
  }

  if (normalized.length >= 10) {
    const p1 = normalized.slice(0, 4);
    const p2 = normalized.slice(4, 8);
    const p3 = normalized.slice(8, 12);
    return p3 ? `${p1}-${p2}-${p3}` : `${p1}-${p2}`;
  }
  return normalized;
}

/**
 * Menghasilkan inisial nama mitra (contoh: "Holland Bakery" -> "HB")
 */
export function computePartnerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Menyaring data sponsor agar atribut audit teknis database (created_at & updated_at)
 * ditahan di server dan tidak diteruskan ke browser pengguna.
 */
export function sanitizeSponsorRecord(
  sponsor: SponsorRecord,
): SanitizedSponsorRecord {
  const { created_at: _created, updated_at: _updated, ...sanitized } = sponsor;
  return sanitized;
}

/**
 * Mengubah DTO Sponsor Backend menjadi PartnerRecord untuk tampilan tabel dan statistik
 */
export function mapSponsorToPartnerRecord(
  sponsor: SanitizedSponsorRecord,
): PartnerRecord {
  const isCompany = sponsor.variant === "company";
  return {
    id: sponsor.id,
    name: sponsor.name,
    initials: computePartnerInitials(sponsor.name),
    type: isCompany ? "Perusahaan" : "Individu",
    categoryId: isCompany ? "perusahaan" : "individu",
    address: sponsor.address ?? "-",
    email: sponsor.email ?? "-",
    phone: formatPartnerPhone(sponsor.phone),
    hidden: Boolean(sponsor.hidden),
    hide_donations: Boolean(sponsor.hide_donations),
    donationCount: 0,
    impactKg: 0,
    lastDonationDate: "-",
    canDelete: true,
  };
}

/**
 * Mengubah DTO Sponsor Backend menjadi PartnerDetailData untuk halaman detail mitra
 */
export function mapSponsorToPartnerDetailData(
  sponsor: SanitizedSponsorRecord,
  stats?: SponsorStatsRecord | null,
  donations: PartnerDonationRecord[] = [],
): PartnerDetailData {
  const isCompany = sponsor.variant === "company";
  const totalActions = stats?.total_donations ?? donations.length;
  const totalFoodKg = Math.round((stats?.total_weight_kg ?? 0) * 10) / 10;
  const avgFoodKgPerAction =
    totalActions > 0 ? Math.round((totalFoodKg / totalActions) * 10) / 10 : 0;

  return {
    id: sponsor.id,
    name: sponsor.name,
    type: isCompany
      ? idPartner.list.filterOptions.company
      : idPartner.list.filterOptions.individual,
    rank: null,
    subtitle: isCompany
      ? idPartner.detail.subtitleCompany
      : idPartner.detail.subtitleIndividual,
    totalRecipients: stats?.total_portions ?? 0,
    totalFoodKg,
    avgFoodKgPerAction,
    totalActions,
    completedDonations: stats?.completed_donations ?? 0,
    activeDonations: stats?.active_donations ?? 0,
    cancelledDonations: stats?.cancelled_donations ?? 0,
    totalVolumeLiters: Math.round((stats?.total_volume_liters ?? 0) * 10) / 10,
    totalFoodItems: stats?.total_food_items ?? 0,
    lastActionLabel: donations.length > 0 ? donations[0].dateLabel : "-",
    address: sponsor.address ?? "-",
    email: sponsor.email ?? "-",
    phone: formatPartnerPhone(sponsor.phone),
    hidden: Boolean(sponsor.hidden),
    hide_donations: Boolean(sponsor.hide_donations),
    donations,
  };
}

/**
 * Server Function: Mengambil daftar mitra sponsor dengan paginasi, filter varian, dan pencarian
 * Endpoint: GET /api/v1/sponsors
 */
export const getPartners = createServerFn({ method: "GET" })
  .validator(
    (data?: {
      page?: number;
      limit?: number;
      variant?: "company" | "individual";
      search?: string;
      hidden?: boolean;
    }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const response = await api.get<{
        status: "success" | "error";
        message: string;
        data: SponsorRecord[];
        meta: SponsorListMeta;
      }>("/v1/sponsors", {
        params: data,
      });

      // Tahan created_at dan updated_at di server function, jangan diteruskan ke browser
      return {
        ...response.data,
        data: response.data.data.map(sanitizeSponsorRecord),
      };
    } catch (error) {
      return handleApiError(error);
    }
  });

/**
 * Server Function: Mengambil detail lengkap sponsor berdasarkan UUID
 * Endpoint: GET /api/v1/sponsors/:id
 */
export const getPartnerDetail = createServerFn({ method: "GET" })
  .validator((data: { id: string }) => {
    if (!data.id) throw new Error(idPartner.validation.idRequired);
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const response = await api.get<{
        status: "success" | "error";
        message: string;
        data: SponsorRecord;
      }>(`/v1/sponsors/${data.id}`);

      // Tahan created_at dan updated_at di server function, jangan diteruskan ke browser
      return {
        ...response.data,
        data: sanitizeSponsorRecord(response.data.data),
      };
    } catch (error) {
      return handleApiError(error);
    }
  });

/**
 * Server Function: Mengambil statistik dampak donasi mitra sponsor
 * Endpoint: GET /api/v1/sponsors/:id/stats
 */
export const getPartnerStats = createServerFn({ method: "GET" })
  .validator((data: { id: string }) => {
    if (!data.id) throw new Error(idPartner.validation.idRequired);
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const response = await api.get<{
        status: "success" | "error";
        message: string;
        data: SponsorStatsRecord;
      }>(`/v1/sponsors/${data.id}/stats`);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  });

/**
 * Server Function: Menambahkan mitra sponsor baru
 * Endpoint: POST /api/v1/sponsors
 */
export const createPartner = createServerFn({ method: "POST" })
  .validator((data: CreateSponsorPayload) => {
    if (!data.name.trim()) throw new Error(idPartner.validation.nameRequired);
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const response = await api.post<{
        status: "success" | "error";
        message: string;
        data: SponsorRecord;
      }>("/v1/sponsors", data);

      // Tahan created_at dan updated_at di server function, jangan diteruskan ke browser
      return {
        ...response.data,
        data: sanitizeSponsorRecord(response.data.data),
      };
    } catch (error) {
      return handleApiError(error);
    }
  });

/**
 * Server Function: Memperbarui profil mitra sponsor yang sudah ada
 * Endpoint: PATCH /api/v1/sponsors/:id
 */
export const updatePartner = createServerFn({ method: "POST" })
  .validator((data: UpdateSponsorPayload) => {
    if (!data.id) throw new Error(idPartner.validation.idRequired);
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const { id, ...payload } = data;
      const response = await api.patch<{
        status: "success" | "error";
        message: string;
        data: SponsorRecord;
      }>(`/v1/sponsors/${id}`, payload);

      // Tahan created_at dan updated_at di server function, jangan diteruskan ke browser
      return {
        ...response.data,
        data: sanitizeSponsorRecord(response.data.data),
      };
    } catch (error) {
      return handleApiError(error);
    }
  });

/**
 * Server Function: Menghapus mitra sponsor secara aman (soft-delete)
 * Endpoint: DELETE /api/v1/sponsors/:id
 */
export const deletePartner = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => {
    if (!data.id) throw new Error(idPartner.validation.idRequired);
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const response = await api.delete<DeleteSponsorResponse>(
        `/v1/sponsors/${data.id}`,
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  });
