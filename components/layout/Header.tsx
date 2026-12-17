import {navigation,linkedEntries} from "@/lib/content";
import { publicSettings } from "@/lib/website-settings";
import { BrandLogo, BookingButton, Contacts, SocialLinks } from "./Brand";
import { Navigation } from "./Navigation";

export async function Header() {
  const [site,entries]=await Promise.all([publicSettings(),linkedEntries()]);
  return <header className="site-header" id="site-top" tabIndex={-1}>
    <div className="top-bar"><div className="shell">
      <span>For the moments that matter.</span>
      <div className="top-details">{site.location}<Contacts settings={site}/><SocialLinks/></div>
    </div></div>
    <div className="shell masthead">
      <BrandLogo name={site.name}/>
      <Navigation menu={navigation(entries)} drawerBrand={<BrandLogo name={site.name}/>} drawerExtras={<><BookingButton/><SocialLinks/></>}/>
      <div className="header-cta"><BookingButton/></div>
    </div>
  </header>;
}
