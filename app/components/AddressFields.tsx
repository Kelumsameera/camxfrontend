import { DISTRICTS } from "@/lib/shop";

export type AddressValues = { name: string; phone: string; address: string; city: string; district: string };

export default function AddressFields({ values, onChange }: { values: AddressValues; onChange: (values: AddressValues) => void }) {
  const set = (field: keyof AddressValues) => (event: { target: { value: string } }) => onChange({ ...values, [field]: event.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="field-label">Full name<input required maxLength={120} autoComplete="name" value={values.name} onChange={set("name")} className="field mt-1.5" /></label>
      <label className="field-label">Phone<input type="tel" required pattern="\+?[0-9 \-]{9,20}" title="A phone number with 9 or more digits" autoComplete="tel" value={values.phone} onChange={set("phone")} className="field mt-1.5" /></label>
      <label className="field-label sm:col-span-2">Street address<input required maxLength={300} autoComplete="street-address" value={values.address} onChange={set("address")} className="field mt-1.5" /></label>
      <label className="field-label">City or town<input required maxLength={100} autoComplete="address-level2" value={values.city} onChange={set("city")} className="field mt-1.5" /></label>
      <label className="field-label">District<select required autoComplete="address-level1" value={values.district} onChange={set("district")} className="field mt-1.5">{DISTRICTS.map((name) => <option key={name}>{name}</option>)}</select></label>
    </div>
  );
}
