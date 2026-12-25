import InfoPage from "../components/InfoPage";
import { getContent, pageMetadata } from "@/lib/server";

export const generateMetadata = () => pageMetadata("privacy-policy");

export default async function Page() { return <InfoPage content={await getContent("privacy-policy")} />; }
