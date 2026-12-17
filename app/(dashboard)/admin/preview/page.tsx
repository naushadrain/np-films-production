import {aboutFallback} from "@/lib/about-page";
import { Workspace } from "@/components/admin/Workspace";
export const metadata = { title: "Studio preview | NP Films Production" };
export default function PreviewPage() {
  return <Workspace about={aboutFallback} preview role="Super Admin" email="studio@example.com" />;
}
