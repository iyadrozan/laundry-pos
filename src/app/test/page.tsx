import { createClient } from "@/lib/supabase/server";

export default async function TestPage() {
  const supabase = await createClient();

  const { data: services, error } = await supabase
    .from("services")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-red-600">Error</h1>
        <pre className="mt-4 p-4 bg-red-50 rounded">
          {JSON.stringify(error, null, 2)}
        </pre>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-green-600 mb-4">
        ✅ Supabase Connected!
      </h1>
      <h2 className="text-lg font-semibold mb-2">
        Services ({services?.length}):
      </h2>
      <div className="grid gap-4">
        {services?.map((service) => (
          <div key={service.id} className="p-4 border rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{service.icon}</span>
              <span className="font-medium">{service.name}</span>
            </div>
            <p className="text-gray-600 mt-1">{service.description}</p>
            <p className="text-green-600 font-semibold mt-1">
              Rp {service.price_per_kg.toLocaleString("id-ID")}/kg
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
