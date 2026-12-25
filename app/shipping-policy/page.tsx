import InfoPage from "../components/InfoPage";
import { getContent, getSettings, pageMetadata } from "@/lib/server";
import { formatPrice } from "@/lib/shop";

export const generateMetadata = () => pageMetadata("shipping-policy");

export default async function ShippingPolicyPage() {
  const [content, { shipping }] = await Promise.all([getContent("shipping-policy"), getSettings()]);
  const special = Object.entries(shipping?.districtRates || {});
  const charge = !shipping ? "The delivery charge for your district is shown at checkout before you place the order." : (
    <>
      <p>{shipping.flatRate ? `Standard delivery is ${formatPrice(shipping.flatRate)} per order.` : "Standard delivery is free."}{shipping.freeThreshold ? ` Orders over ${formatPrice(shipping.freeThreshold)} are delivered free.` : ""}</p>
      {special.length > 0 && <table className="mt-4 w-full text-left text-sm"><thead><tr className="border-b border-border"><th className="py-2 font-semibold">District</th><th className="py-2 text-right font-semibold">Charge</th></tr></thead><tbody>{special.map(([district, rate]) => <tr key={district} className="border-b border-border"><td className="py-2">{district}</td><td className="py-2 text-right">{formatPrice(rate)}</td></tr>)}</tbody></table>}
    </>
  );
  return <InfoPage content={content} slots={{ delivery_charges: charge }} />;
}
