

import CoverLetterHero from "@/components/cover-letter/CoverLetterHero";
import PartnerSection from "@/components/PartnerSection";
import CustomerReviews from "@/components/CustomerReviews";
import CoverLetterCarousel from "@/components/cover-letter/CoverLetterCarousel";
import CoverLetterHowItWorks from "@/components/cover-letter/CoverLetterHowItWorks";
import CoverLetterFeatures from "@/components/cover-letter/CoverLetterFeatures";
import FAQSection from "@/components/FAQSection";
import FinalCTA from "@/components/FinalCTA";
import CoverLetterHeader from "@/components/cover-letter/CoverLetterHeader";

export const metadata = {
  title: "Cover Letter Builder | QORLIQ CV",
  description:
    "Create a professional and personalized cover letter with QORLIQ CV.",
};

export default function CoverLetterPage() {
  return (
    <main className="min-h-screen bg-background font-sans">
        <CoverLetterHeader/>
    

      <CoverLetterHero />
      <PartnerSection/>
      <CustomerReviews/>
      <CoverLetterCarousel/>
        <CoverLetterHowItWorks/>
        <CoverLetterFeatures/>
        <FAQSection/>
        <FinalCTA/>
    
      
    </main>
  );
}