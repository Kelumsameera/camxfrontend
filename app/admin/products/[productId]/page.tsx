"use client";

import { useParams } from "next/navigation";
import { useApi } from "@/lib/useApi";
import ProductForm, { type AdminProduct } from "../../ProductForm";
import { AdminPage, LoadState } from "../../ui";

export default function EditProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const { data, loading, error, reload } = useApi<AdminProduct>(`/api/products/${productId}`);
  return data && !loading ? <ProductForm key={data.productId} product={data} /> : <AdminPage title="Edit product"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
}
