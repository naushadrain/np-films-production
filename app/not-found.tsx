import Link from "next/link";
import { Photo } from "@/components/home/Photo";
export default function NotFound() {
  return (
    <article className="ed">
      <div className="ed-cover">
        <Photo frame="ceremony" sizes="100vw" />
        <div className="shell">
          <small>404 · Page not found</small>
          <h1>This moment seems to have slipped away.</h1>
          <p>Try the portfolio or head home to find your way back.</p>
          <div className="ed-links">
            <Link className="ed-button" href="/">
              Return to Home
            </Link>
            <Link href="/portfolio">Explore Portfolio</Link>
            <Link href="/contact">Contact Us</Link>
          </div>
        </div>
      </div>
    </article>
  );
}
