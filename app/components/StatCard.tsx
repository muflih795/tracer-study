// app/components/StatCard.tsx
"use client";

type StatCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
};

export default function StatCard({ title, value, subtitle }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl shadow px-5 py-4 flex flex-col justify-between">
      <div className="text-sm text-gray-500 font-semibold">{title}</div>
      <div className="mt-2 text-2xl font-bold text-gray-900">{value}</div>
      {subtitle && (
        <div className="mt-1 text-xs text-gray-500 leading-snug">
          {subtitle}
        </div>
      )}
    </div>
  );
}
