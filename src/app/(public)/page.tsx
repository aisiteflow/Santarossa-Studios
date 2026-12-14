import React from "react";
import { HeroSection } from "@/components/marketing/HeroSection";
import { SelectedWorkSection } from "@/components/marketing/SelectedWorkSection";
import { HowItWorksSection } from "@/components/marketing/HowItWorksSection";
import { IndustriesSection } from "@/components/marketing/IndustriesSection";
import { PricingSection } from "@/components/marketing/PricingSection";
import { FinalCtaSection } from "@/components/marketing/FinalCtaSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <SelectedWorkSection />
      <HowItWorksSection />
      <IndustriesSection />
      <PricingSection />
      <FinalCtaSection />
    </>
  );
}
