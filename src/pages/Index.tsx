import { useState, useEffect, useRef } from "react";
import { PricingCalculator } from "@/components/PricingCalculator";
import { AWSGlobe } from "@/components/AWSGlobe";

const Index = () => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (containerRef.current) {
        const scrollTop = window.scrollY;
        const windowHeight = window.innerHeight;
        // Calculate scroll progress (0 to 1) over the first viewport height
        const progress = Math.min(scrollTop / windowHeight, 1);
        setScrollProgress(progress);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Calculate transform values based on scroll
  const globeOpacity = 1 - scrollProgress;
  const globeScale = 1 + scrollProgress * 0.5; // Subtle zoom in effect
  const calculatorOpacity = scrollProgress;
  const calculatorTranslateY = (1 - scrollProgress) * 50;

  return (
    <div ref={containerRef} className="relative">
      {/* Landing Section with Globe */}
      <section
        className="fixed top-0 left-0 w-full h-screen bg-background overflow-hidden"
        style={{
          opacity: globeOpacity,
          pointerEvents: scrollProgress > 0.9 ? "none" : "auto",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: `scale(${globeScale})`,
            transformOrigin: "center center",
            transition: "transform 0.1s ease-out",
          }}
        >
          <AWSGlobe fullScreen />
        </div>
        
        {/* Overlay Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
          <div className="text-center space-y-8 px-4">
            <h1 className="text-6xl md:text-8xl font-bold animate-fade-in">
              AWS <span className="text-primary">Cloud Explorer</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground animate-slide-up">
              Visualize global infrastructure and calculate costs
            </p>
            <div className="animate-bounce mt-16">
              <p className="text-muted-foreground flex items-center justify-center gap-2">
                <span>Scroll to explore</span>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                  />
                </svg>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Spacer to enable scrolling */}
      <div className="h-screen" />

      {/* Calculator Section */}
      <section
        className="min-h-screen relative z-10"
        style={{
          opacity: calculatorOpacity,
          transform: `translateY(${calculatorTranslateY}px)`,
          transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
        }}
      >
        <PricingCalculator />
      </section>
    </div>
  );
};

export default Index;
