// app/components/OlapStats.tsx
"use client";

import { FactRow } from "./types";
import StatCard from "./StatCard";

type Props = {
  filtered: FactRow[];
};

export default function OlapStats({ filtered }: Props) {
  const totalAlumni = filtered.length;

  const countByStatus = (s: string) =>
    filtered.filter((r) => r.status_pekerjaan === s).length;

  const totalBekerja = countByStatus("Bekerja");
  const totalWirausaha = countByStatus("Wirausaha");
  const totalStudiLanjut = countByStatus("Studi Lanjut");
  const totalBelum = countByStatus("Belum Bekerja / Belum Terdata");

  const totalDenganStatus =
    totalBekerja + totalWirausaha + totalStudiLanjut + totalBelum || 1;

  const persen = (n: number) =>
    Math.round((n / totalDenganStatus) * 100);

  return (
    <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <StatCard
        title="Total Alumni (sesuai filter)"
        value={`${totalAlumni} Orang`}
      />
      <StatCard
        title="Alumni Bekerja"
        value={totalBekerja}
        subtitle={`${persen(totalBekerja)}% dari alumni berstatus`}
      />
      <StatCard
        title="Studi Lanjut"
        value={totalStudiLanjut}
        subtitle={`${persen(totalStudiLanjut)}% dari alumni berstatus`}
      />
      <StatCard
        title="Wirausaha"
        value={totalWirausaha}
        subtitle={`${persen(totalWirausaha)}% dari alumni berstatus`}
      />
    </section>
  );
}
