import { FeaturedEventsStrip } from '../components/home/FeaturedEventsStrip';
import { FeaturesGrid } from '../components/home/FeaturesGrid';
import { HeroSection } from '../components/home/HeroSection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';

export function HomePage() {
  return (
    <div className="space-y-14">
      <HeroSection />
      <FeaturedEventsStrip />
      <FeaturesGrid />
      <HowItWorksSection />
    </div>
  );
}
