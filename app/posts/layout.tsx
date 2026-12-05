import type { Metadata } from "next";

// Las rutas de posts son autenticadas: no se indexan (SPEC 34).
export const metadata: Metadata = {
  robots: { index: false },
};

export default function PostsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
