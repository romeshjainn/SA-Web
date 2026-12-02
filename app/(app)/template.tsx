export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">{children}</div>;
}
