import Logo from "../components/Logo";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-canvas bg-[radial-gradient(700px_300px_at_50%_0%,rgba(198,244,50,0.07),transparent)] px-4 py-10 font-sans">
      <div className="flex w-full max-w-[380px] flex-col gap-[18px] rounded-2xl border border-edge bg-app p-8">
        <Logo size="lg" />
        {children}
      </div>
    </div>
  );
}
