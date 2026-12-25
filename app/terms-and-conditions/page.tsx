import InfoPage from "../components/InfoPage";
import { getContent, pageMetadata } from "@/lib/server";

export const generateMetadata = () => pageMetadata("terms-and-conditions");

export default async function Page() { return <InfoPage content={await getContent("terms-and-conditions")} />; }
