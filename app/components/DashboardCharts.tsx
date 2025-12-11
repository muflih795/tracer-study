// app/components/DashboardCharts.tsx
"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

type SimpleItem = { name: string; value: number };
type YearItem = { year: number; total: number; bekerja: number };

const COLORS = ["#2563eb", "#16a34a", "#f97316", "#dc2626", "#7c3aed"];

type Props = {
  yearlySummary: YearItem[];
  statusDistrib: SimpleItem[];
  instansiDistrib: SimpleItem[];
  kesesuaianDistrib: SimpleItem[];
  genderDistrib: SimpleItem[];
};

export default function DashboardCharts({
  yearlySummary,
  statusDistrib,
  instansiDistrib,
  kesesuaianDistrib,
  genderDistrib,
}: Props) {
  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Tren lulusan & bekerja per tahun */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Tren Lulusan & Bekerja per Tahun
        </h2>
        {yearlySummary.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada data tahun lulus terisi.
          </p>
        ) : (
          <div className="w-full h-72">
            <ResponsiveContainer>
              <LineChart data={yearlySummary}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Lulusan"
                  stroke="#2563eb"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="bekerja"
                  name="Lulusan Bekerja"
                  stroke="#16a34a"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Distribusi status pekerjaan */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Distribusi Status Pekerjaan
        </h2>
        {statusDistrib.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada data status pekerjaan.
          </p>
        ) : (
          <div className="w-full h-72 flex">
            <ResponsiveContainer>
              <PieChart>
                <Tooltip />
                <Legend />
                <Pie
                  data={statusDistrib}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {statusDistrib.map((entry, index) => (
                    <Cell
                      key={`status-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Distribusi jenis instansi */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Distribusi Jenis Instansi
        </h2>
        {instansiDistrib.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada data jenis instansi.
          </p>
        ) : (
          <div className="w-full h-72">
            <ResponsiveContainer>
              <BarChart data={instansiDistrib}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" name="Jumlah Alumni">
                  {instansiDistrib.map((entry, index) => (
                    <Cell
                      key={`instansi-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Kesesuaian & Gender */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Kesesuaian Bidang & Distribusi Gender
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-72">
          <div className="w-full h-full">
            {kesesuaianDistrib.length === 0 ? (
              <p className="text-sm text-gray-500">
                Tidak ada data kesesuaian.
              </p>
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Tooltip />
                  <Pie
                    data={kesesuaianDistrib}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={70}
                  >
                    {kesesuaianDistrib.map((entry, index) => (
                      <Cell
                        key={`kesesuaian-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="w-full h-full">
            {genderDistrib.length === 0 ? (
              <p className="text-sm text-gray-500">
                Tidak ada data jenis kelamin.
              </p>
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Tooltip />
                  <Pie
                    data={genderDistrib}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={70}
                  >
                    {genderDistrib.map((entry, index) => (
                      <Cell
                        key={`gender-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
