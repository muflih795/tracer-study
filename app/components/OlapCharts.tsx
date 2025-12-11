// app/components/OlapCharts.tsx
"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { GroupItem } from "./types";

type Props = {
  byProgram: GroupItem[];
  byGender: GroupItem[];
  byStatusKerja: GroupItem[];
  byJenisInstansi: GroupItem[];
};

const COLORS = ["#2563eb", "#16a34a", "#f97316", "#dc2626", "#7c3aed"];

export default function OlapCharts({
  byProgram,
  byGender,
  byStatusKerja,
  byJenisInstansi,
}: Props) {
  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Distribusi Status Pekerjaan */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Distribusi Status Pekerjaan
        </h2>
        <div className="w-full h-72">
          {byStatusKerja.length === 0 ? (
            <p className="text-sm text-gray-500">
              Tidak ada data untuk status pekerjaan.
            </p>
          ) : (
            <ResponsiveContainer>
              <PieChart>
                <Tooltip />
                <Pie
                  data={byStatusKerja}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={50}
                  outerRadius={80}
                >
                  {byStatusKerja.map((entry, index) => (
                    <Cell
                      key={`status-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Distribusi Jenis Instansi */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Distribusi Jenis Instansi
        </h2>
        <div className="w-full h-72">
          {byJenisInstansi.length === 0 ? (
            <p className="text-sm text-gray-500">
              Tidak ada data jenis instansi.
            </p>
          ) : (
            <ResponsiveContainer>
              <BarChart data={byJenisInstansi}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value">
                  {byJenisInstansi.map((entry, index) => (
                    <Cell
                      key={`instansi-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Distribusi Program Studi (kalau admin) */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Distribusi Alumni per Program Studi
        </h2>
        <div className="w-full h-72">
          {byProgram.length === 0 ? (
            <p className="text-sm text-gray-500">
              Tidak ada data program studi.
            </p>
          ) : (
            <ResponsiveContainer>
              <BarChart data={byProgram}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value">
                  {byProgram.map((entry, index) => (
                    <Cell
                      key={`prodi-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Distribusi Gender */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h2 className="font-semibold text-gray-800 mb-3">
          Distribusi Jenis Kelamin
        </h2>
        <div className="w-full h-72">
          {byGender.length === 0 ? (
            <p className="text-sm text-gray-500">
              Tidak ada data jenis kelamin.
            </p>
          ) : (
            <ResponsiveContainer>
              <PieChart>
                <Tooltip />
                <Pie
                  data={byGender}
                  dataKey="value"
                  nameKey="label"
                  outerRadius={80}
                >
                  {byGender.map((entry, index) => (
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
    </section>
  );
}
