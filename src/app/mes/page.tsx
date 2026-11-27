import type { Metadata } from "next";
import { MesWorkspace } from "@/components/mes/MesWorkspace";

export const metadata: Metadata = {
  title: "MES workbench",
  description: "Work orders, production confirmation, SQL, REST APIs, C#/.NET services, and ERP integration.",
};

export default function MesPage() {
  return (
    <div className="mx-auto min-w-0 max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <MesWorkspace />
    </div>
  );
}
