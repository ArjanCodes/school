import Image from "next/image";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-12">
      <Image
        src="/logo-dark.png"
        alt="ArjanCodes"
        width={160}
        height={40}
        className="hidden h-auto dark:block"
        priority
      />
      <Image
        src="/logo-light.png"
        alt="ArjanCodes"
        width={160}
        height={40}
        className="h-auto dark:hidden"
        priority
      />
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
