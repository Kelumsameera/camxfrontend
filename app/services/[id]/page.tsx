import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { SERVICES } from "@/lib/services";

type Props = { params: Promise<{ id: string }> };
const find = async (params: Props["params"]) => { const { id } = await params; return SERVICES.find((service) => service.slug === id); };

export const generateStaticParams = () => SERVICES.map((service) => ({ id: service.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await find(params);
  return service ? { title: service.title, description: service.description, alternates: { canonical: `/services/${service.slug}` } } : { title: "Service not found" };
}

export default async function ServicePage({ params }: Props) {
  const service = await find(params);
  if (!service) notFound();
  return (
    <main className="page">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link href="/services" className="link text-sm">All services</Link>
        <h1 className="title mt-4">{service.title}</h1>
        <p className="mt-4 text-lg leading-8 text-subtle">{service.description}</p>
        <h2 className="mt-10 text-xl font-semibold">What is included</h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">{service.features.map((feature) => <li key={feature} className="flex gap-3 py-4"><Check aria-hidden size={20} className="shrink-0 text-emerald-600" />{feature}</li>)}</ul>
        <Link href={`/contact?subject=${encodeURIComponent(service.title)}`} className="btn btn-primary mt-8">Get a quotation</Link>
      </div>
    </main>
  );
}
