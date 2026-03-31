import { getServices } from "@/app/(dashboard)/services/actions";
import { ServicesManager } from "@/components/dashboard/services/services-manager";

export default async function ServicesPage() {
  const result = await getServices();

  if (!result.success) {
    return (
      <div className="rounded-[2rem] border border-red-200 bg-red-50 p-5 text-red-700">
        {result.error}
      </div>
    );
  }

  return <ServicesManager services={result.data} />;
}
