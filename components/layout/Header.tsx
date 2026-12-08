import { site } from "@/config/site";
import { BrandLogo, BookingButton, Contacts, SocialLinks } from "./Brand";
import { Navigation } from "./Navigation";

export function Header() {
  return <header className="site-header" id="site-top" tabIndex={-1}>
    <div className="top-bar"><div className="shell">
      <span>For the moments that matter.</span>
      <div className="top-details">{site.locations.join(" · ")}<Contacts/><SocialLinks/></div>
    </div></div>
    <div className="shell masthead">
      <BrandLogo/>
      <Navigation drawerBrand={<BrandLogo/>} drawerExtras={<><BookingButton/><SocialLinks/></>}/>
      <div className="header-cta"><BookingButton/></div>
    </div>
  </header>;
}
