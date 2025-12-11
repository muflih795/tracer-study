// app/components/Header.tsx

type HeaderProps = {
  title?: string;      // judul di kiri
  rightText?: string;  // teks kecil di kanan (opsional)
};

export default function Header({
  title,
  rightText,
}: HeaderProps) {
  return (
    <header className="w-full h-16 bg-white shadow flex items-center justify-between px-6 sticky top-0 z-10">
      <h1 className="text-black font-semibold">
        {title ?? "Dashboard Tracer Study"}
      </h1>
      <span className="text-black">
        {rightText ?? ""}
      </span>
    </header>
  );
}
