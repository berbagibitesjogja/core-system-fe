import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  buildDashboardImpactStats,
  DashboardWelcomeBanner,
  DashboardImpactStats,
  DashboardChartsRow,
  DashboardActivityCard,
  DashboardQuickActions,
  DashboardSkeleton,
} from "#/components/pages/dashboard";
import { useUserProfile } from "#/hooks";
import { getGlobalDonationStats } from "#/services/donationService";

export const Route = createFileRoute("/admin/_auth/dashboard")({
  component: DashboardPage,
});

/**
 * DashboardPage: Halaman dashboard utama administrator Berbagi Bites Jogja (BBJ).
 * Mengimplementasikan State Super Admin (Figma 112:318) dan State Loading (Figma 114:835).
 */
function DashboardPage() {
  const { name, isSuperAdmin } = useUserProfile();
  const getGlobalDonationStatsFn = useServerFn(getGlobalDonationStats);

  const statsQuery = useQuery({
    queryKey: ["donation-stats"],
    queryFn: () => getGlobalDonationStatsFn(),
    staleTime: 1000 * 60 * 5,
  });

  const impactStats = React.useMemo(() => {
    if (statsQuery.data?.data) {
      return buildDashboardImpactStats(statsQuery.data.data);
    }
    return undefined;
  }, [statsQuery.data]);

  const isLoading = statsQuery.isLoading;

  return (
    <div className="space-y-6 w-full">
      {isLoading ? (
        /* State 2: Dashboard Loading Skeleton (Figma 114:835) */
        <DashboardSkeleton isSuperAdmin={isSuperAdmin} />
      ) : (
        /* State 1: Dashboard Super Admin Normal (Figma 112:318) */
        <div className="space-y-6">
          {/* 1. Welcome Greeting Banner */}
          <DashboardWelcomeBanner userName={name} />

          {/* 2. Baris Metrik Dampak Kami */}
          <DashboardImpactStats stats={impactStats} />

          {/* 3. Baris Grafik Interaktif (Heroes & Food Stats) */}
          <DashboardChartsRow />

          {/* 4. Baris Aktivitas Terbaru & Aksi Cepat */}
          <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
            {isSuperAdmin && (
              <DashboardActivityCard className="w-full lg:flex-1" />
            )}

            {/* Aksi Cepat (Pintasan Tambah Donasi, Ajukan Reimburse, dsb.) */}
            <DashboardQuickActions
              layout={isSuperAdmin ? "vertical" : "horizontal"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
