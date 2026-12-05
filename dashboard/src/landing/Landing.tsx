import SiteFooter from "../components/SiteFooter.tsx";
import SiteHeader from "../components/SiteHeader.tsx";
import Hero from "./Hero.tsx";
import WhyStack from "./WhyStack.tsx";
import HowItWorks from "./how/HowItWorks.tsx";

export default function Landing() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <WhyStack />
      </main>
      <SiteFooter />
    </div>
  );
}
