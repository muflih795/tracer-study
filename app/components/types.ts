// app/components/types.ts

export type FactRow = {
  nim: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  program_studi: string;
  tahun_lulus: number | null;
  status_lulus: string;
  status_pekerjaan: string;
  jenis_instansi: string;
};

export type GroupItem = {
  label: string;
  value: number;
};
