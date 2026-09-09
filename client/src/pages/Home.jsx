import HeroCarousel from '../components/home/HeroCarousel';
import AboutSection from '../components/home/AboutSection';
import ImpactNumbers from '../components/home/ImpactNumbers';
import AayanshFeature from '../components/home/InitiativesSection';
import Flipbook from '../components/home/Flipbook';
import VideoSection from '../components/home/VideoSection';
import GalleryStrip from '../components/home/GalleryStrip';
import GetInvolved from '../components/home/GetInvolved';

export default function Home() {
  return (
    <>
      <HeroCarousel />
      <Flipbook />
      <VideoSection />
      <AboutSection />
      <ImpactNumbers />
      <AayanshFeature />
      <GalleryStrip />
      <GetInvolved />
    </>
  );
}
