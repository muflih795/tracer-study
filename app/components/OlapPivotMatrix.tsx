// app/components/OlapPivotMatrix.tsx
"use client";

type Props = {
  pivot: Record<number, Record<string, number>>;
  yearList: number[];
};

export default function OlapPivotMatrix({ pivot, yearList }: Props) {
  // kumpulkan semua status pekerjaan yang muncul di pivot
  const statusSet = new Set<string>();
  for (const y of yearList) {
    const row = pivot[y];
    Object.keys(row).forEach((s) => statusSet.add(s));
  }
  const statusList = Array.from(statusSet);

  return (
    <section className="bg-white rounded-2xl shadow p-5">
      <h2 className="font-semibold mb-3 text-black">
        Matriks Tahun Lulus × Status Pekerjaan
      </h2>

      {yearList.length === 0 ? (
        <p className="text-sm text-gray-500">
          Tidak ada data tahun lulus untuk kombinasi filter saat ini.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 pr-4 text-black">
                  Tahun Lulus
                </th>
                {statusList.map((s) => (
                  <th key={s} className="text-right py-2 px-2 text-black">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {yearList.map((y) => (
                <tr key={y} className="border-b last:border-b-0">
                  <td className="py-1 pr-4 text-black">{y}</td>
                  {statusList.map((s) => (
                    <td
                      key={s}
                      className="py-1 px-2 text-right text-black"
                    >
                      {pivot[y]?.[s] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
