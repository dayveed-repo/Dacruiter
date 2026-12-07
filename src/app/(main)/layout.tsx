import DasboardWrapper from "./DasboardWrapper";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex h-screen w-full bg-app font-sans">
      <DasboardWrapper>{children}</DasboardWrapper>
    </div>
  );
}
