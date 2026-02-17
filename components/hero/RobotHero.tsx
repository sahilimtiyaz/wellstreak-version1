"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Arms } from "@/components/hero/robotParts/Arms";
import { Head } from "@/components/hero/robotParts/Head";
import { SuitAdvanced } from "@/components/hero/robotParts/SuitAdvanced";
import { SuitBasic } from "@/components/hero/robotParts/SuitBasic";
import { Torso } from "@/components/hero/robotParts/Torso";

type RobotHeroProps = {
  workspaceReady: boolean;
};

export function RobotHero({ workspaceReady }: RobotHeroProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const neckRef = useRef<HTMLDivElement | null>(null);
  const torsoRef = useRef<HTMLDivElement | null>(null);
  const leftArmRef = useRef<HTMLDivElement | null>(null);
  const rightArmRef = useRef<HTMLDivElement | null>(null);
  const suitBasicRef = useRef<HTMLDivElement | null>(null);
  const suitAdvancedRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const [eyesOpen, setEyesOpen] = useState(false);
  const [mobileMode, setMobileMode] = useState(false);

  const particles = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, index) => ({
        id: index,
        left: `${(index * 17) % 100}%`,
        top: `${(index * 29) % 100}%`,
        duration: `${7 + (index % 6) * 1.2}s`,
        delay: `${(index % 8) * 0.4}s`,
      })),
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setEyesOpen(true), 500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = window.matchMedia("(max-width: 767px)");
    const updateMobileState = () => setMobileMode(mm.matches);
    updateMobileState();
    mm.addEventListener("change", updateMobileState);
    return () => mm.removeEventListener("change", updateMobileState);
  }, []);

  useEffect(() => {
    if (!sectionRef.current) {
      return;
    }

    const context = gsap.context(() => {
      const shared = [
        neckRef.current,
        torsoRef.current,
        leftArmRef.current,
        rightArmRef.current,
        suitBasicRef.current,
      ].filter(Boolean) as Element[];
      gsap.set(shared, { autoAlpha: 0, y: 50, willChange: "transform, opacity" });
      if (suitAdvancedRef.current) {
        gsap.set(suitAdvancedRef.current, { autoAlpha: 0, y: 50, willChange: "transform, opacity" });
      }
      if (headRef.current) {
        gsap.set(headRef.current, { autoAlpha: 1, y: -20, willChange: "transform, opacity" });
      }
      if (ctaRef.current) {
        gsap.set(ctaRef.current, { autoAlpha: 0, y: 30, willChange: "transform, opacity" });
      }

      if (mobileMode) {
        gsap.set(shared, {
          autoAlpha: 1,
          y: 0,
        });
        if (suitAdvancedRef.current) {
          gsap.set(suitAdvancedRef.current, { autoAlpha: 0.32, y: 0 });
        }
        if (headRef.current) {
          gsap.set(headRef.current, { y: 0 });
        }
        if (ctaRef.current) {
          gsap.set(ctaRef.current, { autoAlpha: 1, y: 0 });
        }
        return;
      }

      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      const armTargets = [leftArmRef.current, rightArmRef.current].filter(Boolean) as Element[];

      timeline
        .to(headRef.current, { y: 0, duration: 0.16 }, 0)
        .to(neckRef.current, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.05)
        .to(torsoRef.current, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.22)
        .to(armTargets, { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.05 }, 0.4)
        .to(suitBasicRef.current, { autoAlpha: 1, y: 0, duration: 0.22 }, 0.58)
        .to(suitAdvancedRef.current, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.78)
        .to(ctaRef.current, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.62);
    }, sectionRef);

    return () => context.revert();
  }, [mobileMode]);

  return (
    <div ref={sectionRef} className="robot-section">
      <div className="robot-stage">
        <div className="robot-atmosphere">
          <div className="robot-grid" />
          <div className="robot-radial robot-radial-a" />
          <div className="robot-radial robot-radial-b" />
          <div className="robot-radial robot-radial-c" />

          <div className="robot-particles" aria-hidden>
            {particles.map((item) => (
              <span
                key={item.id}
                className="robot-particle"
                style={{
                  left: item.left,
                  top: item.top,
                  animationDuration: item.duration,
                  animationDelay: item.delay,
                }}
              />
            ))}
          </div>
        </div>

        <div className="robot-model">
          <div ref={headRef} className="robot-layer robot-head">
            <Head className="h-full w-full" />

            <motion.div
              className="robot-eyes"
              initial={{ opacity: 0 }}
              animate={{ opacity: eyesOpen ? 1 : 0 }}
              transition={{ duration: 0.8, ease: [0.24, 1, 0.36, 1] }}
            >
              <span className="robot-eye robot-eye-left" />
              <span className="robot-eye robot-eye-right" />
            </motion.div>
          </div>

          <div ref={neckRef} className="robot-layer robot-neck" />

          <div ref={torsoRef} className="robot-layer robot-torso">
            <Torso className="h-full w-full" />
          </div>

          <div ref={leftArmRef} className="robot-layer robot-arm robot-arm-left">
            <Arms side="left" className="h-full w-full" />
          </div>
          <div ref={rightArmRef} className="robot-layer robot-arm robot-arm-right">
            <Arms side="right" className="h-full w-full" />
          </div>

          <div ref={suitBasicRef} className="robot-layer robot-suit-basic">
            <SuitBasic className="h-full w-full" />
          </div>

          <div ref={suitAdvancedRef} className="robot-layer robot-suit-advanced advanced-suit">
            <SuitAdvanced className="h-full w-full" />
          </div>
        </div>

        <div ref={ctaRef} className="robot-cta">
          <p className="robot-cta-kicker">HUMAN INTELLIGENCE. AUTOMATED.</p>
          <span className="robot-cta-underline" />
          <Link href={workspaceReady ? "/dashboard/agents/new" : "/signup"} className="btn-brand px-5 py-3 text-sm">
            Hire Your AI Workforce
          </Link>
        </div>
      </div>
    </div>
  );
}
