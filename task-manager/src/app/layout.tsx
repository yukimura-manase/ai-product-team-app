import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Toaster } from "@/components/ui/sonner";
import { getProjects } from "@/lib/queries/projects";
import { getTags } from "@/lib/queries/tags";

export const metadata: Metadata = {
  title: "タスク管理",
  description: "個人タスク管理ツール",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [projects, tags] = await Promise.all([getProjects(), getTags()]);

  return (
    <html lang="ja">
      <body className="bg-slate-50 font-sans text-slate-800 antialiased">
        <div className="flex min-h-screen">
          <Suspense>
            <AppSidebar projects={projects} tags={tags} />
          </Suspense>
          <div className="flex min-w-0 flex-1 flex-col">
            <Suspense>
              <AppHeader
                projects={projects.map(({ id, name }) => ({ id, name }))}
                tags={tags}
              />
            </Suspense>
            <main className="flex-1 p-6">{children}</main>
          </div>
        </div>
        <Toaster position="bottom-right" duration={4000} />
      </body>
    </html>
  );
}
