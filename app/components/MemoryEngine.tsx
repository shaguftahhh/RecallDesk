"use client";

import { motion, useReducedMotion } from "motion/react";

type MemoryEngineProps = { variant?: "showcase" | "command" };

/** RecallDesk's context engine: customer signals converge, persist, and inform a reply. */
export default function MemoryEngine({ variant = "showcase" }: MemoryEngineProps) {
  const reduce = useReducedMotion();
  const reveal = (delay: number) => reduce
    ? { initial: { pathLength: 1 }, animate: { pathLength: 1 }, transition: { duration: 0 } }
    : { initial: { pathLength: 0, opacity: 0.4 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 1.1, delay, ease: "easeOut" as const } };

  return (
    <div className={`memory-engine memory-engine-${variant}`} role="img" aria-label="RecallDesk memory engine connects customer conversations, remembered context and useful replies">
      <div className="engine-caption"><span><i/> RECALLDESK / CONTEXT ENGINE</span><small>RETRIEVE · CONNECT · RESPOND</small></div>
      <svg className="engine-svg" viewBox="0 0 800 440" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="engineTrace" x1="90" y1="125" x2="710" y2="310" gradientUnits="userSpaceOnUse"><stop stopColor="#54B9D8" stopOpacity=".1"/><stop offset=".48" stopColor="#86E5E1" stopOpacity=".9"/><stop offset="1" stopColor="#6499E9" stopOpacity=".4"/></linearGradient>
          <linearGradient id="engineFacet" x1="360" y1="140" x2="460" y2="315" gradientUnits="userSpaceOnUse"><stop stopColor="#89DCE5" stopOpacity=".28"/><stop offset="1" stopColor="#4479B7" stopOpacity=".04"/></linearGradient>
          <linearGradient id="engineCore" x1="380" y1="186" x2="430" y2="264" gradientUnits="userSpaceOnUse"><stop stopColor="#C1F9F2"/><stop offset="1" stopColor="#67BCE0"/></linearGradient>
          <filter id="engineSoftLight" x="310" y="115" width="190" height="230" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="19"/></filter>
          <pattern id="engineGrid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="#C4E6E5" strokeOpacity=".055"/></pattern>
        </defs>
        <path d="M0 0H800V440H0z" fill="url(#engineGrid)"/>
        <path d="M42 108H758M42 220H758M42 332H758M144 42V398M400 42V398M656 42V398" stroke="#B8D9D7" strokeOpacity=".07"/>

        <motion.path d="M104 136C211 136 232 209 333 209" stroke="url(#engineTrace)" strokeWidth="1.5" {...reveal(.12)}/>
        <motion.path d="M104 303C212 303 236 234 333 234" stroke="url(#engineTrace)" strokeWidth="1.5" {...reveal(.28)}/>
        <motion.path d="M467 209C563 209 589 136 694 136" stroke="url(#engineTrace)" strokeWidth="1.5" {...reveal(.44)}/>
        <motion.path d="M467 234C565 234 590 303 694 303" stroke="url(#engineTrace)" strokeWidth="1.5" {...reveal(.6)}/>
        <path d="M104 136H176M104 303H176M624 136H694M624 303H694" stroke="#9BC5C7" strokeOpacity=".34" strokeDasharray="3 7"/>

        <g className="engine-label engine-label-one"><rect x="42" y="101" width="132" height="68" rx="5" fill="#14252C" stroke="#9CCACB" strokeOpacity=".3"/><path d="M56 118h12v12H56z" fill="#6BC9D8" fillOpacity=".22" stroke="#81CFD9" strokeOpacity=".65"/><path d="M59 124h6M62 121v6" stroke="#A9EEF0" strokeWidth="1"/><text x="78" y="124" fill="#DCECE9" fontSize="11" fontFamily="Inter, sans-serif">Customer issue</text><text x="56" y="147" fill="#92AAA9" fontSize="9" fontFamily="Inter, sans-serif">Conversation signal</text></g>
        <g className="engine-label engine-label-two"><rect x="42" y="269" width="132" height="68" rx="5" fill="#14252C" stroke="#9CCACB" strokeOpacity=".3"/><circle cx="62" cy="289" r="7" stroke="#90C9D1" strokeOpacity=".7"/><path d="M59 289h6M62 286v6" stroke="#B2E4E3"/><text x="78" y="294" fill="#DCECE9" fontSize="11" fontFamily="Inter, sans-serif">Customer signal</text><text x="56" y="317" fill="#92AAA9" fontSize="9" fontFamily="Inter, sans-serif">Preference · history</text></g>
        <g className="engine-label engine-label-three"><rect x="626" y="101" width="132" height="68" rx="5" fill="#16262E" stroke="#9CCACB" strokeOpacity=".34"/><path d="M641 119h12v11h-12zM644 122h6M644 125h6" stroke="#92D7D8" strokeWidth="1"/><text x="661" y="124" fill="#DCECE9" fontSize="11" fontFamily="Inter, sans-serif">Long-term memory</text><text x="640" y="147" fill="#92AAA9" fontSize="9" fontFamily="Inter, sans-serif">Retrieved from Hindsight</text></g>
        <g className="engine-label engine-label-four"><rect x="626" y="269" width="132" height="68" rx="5" fill="#18282E" stroke="#9CCACB" strokeOpacity=".34"/><path d="M641 287h12v12h-12z" fill="#78D9CE" fillOpacity=".14" stroke="#92D8D3" strokeOpacity=".8"/><path d="m644 293 3 3 5-6" stroke="#B7F4E8" strokeWidth="1.2"/><text x="661" y="294" fill="#DCECE9" fontSize="11" fontFamily="Inter, sans-serif">Better response</text><text x="640" y="317" fill="#92AAA9" fontSize="9" fontFamily="Inter, sans-serif">Context carried forward</text></g>

        <circle cx="400" cy="220" r="78" fill="#83D9E3" fillOpacity=".12" filter="url(#engineSoftLight)"/>
        <g className="engine-prism">
          <path d="m400 124 66 39v91l-66 44-66-44v-91z" fill="url(#engineFacet)" stroke="#9DE0E3" strokeOpacity=".6" strokeWidth="1.2"/>
          <path d="m400 124 66 39-66 39-66-39z" fill="#91DDE4" fillOpacity=".11" stroke="#B6E8E5" strokeOpacity=".55"/>
          <path d="m334 163 66 39v96l-66-44z" fill="#558EB1" fillOpacity=".13" stroke="#97C7D5" strokeOpacity=".44"/>
          <path d="m466 163-66 39v96l66-44z" fill="#5D7FBD" fillOpacity=".14" stroke="#9AB8E5" strokeOpacity=".48"/>
          <path d="m368 182 32-19 32 19v41l-32 21-32-21z" fill="#14252C" stroke="#B8EBE6" strokeOpacity=".65"/>
          <path d="m400 163 32 19-32 20-32-20z" fill="#A5EAE3" fillOpacity=".2" stroke="#BEEDE6" strokeOpacity=".75"/>
          <path d="M368 182v41l32 21v-42z" fill="#4E8A9E" fillOpacity=".36" stroke="#A5DCD8" strokeOpacity=".62"/>
          <path d="M432 182v41l-32 21v-42z" fill="#5B83BD" fillOpacity=".38" stroke="#ABC9ED" strokeOpacity=".65"/>
          <path d="m400 190 13 8v16l-13 8-13-8v-16z" fill="url(#engineCore)" fillOpacity=".88"/>
          <path d="m400 190 13 8-13 8-13-8z" fill="#D5FFF4" fillOpacity=".75"/>
          <path d="M400 206v16l13-8v-16z" fill="#5BAED1" fillOpacity=".9"/>
          <circle cx="400" cy="202" r="3" fill="#F2FFF6"/>
        </g>
        <path d="M295 220h35m140 0h35" stroke="#D6F8F0" strokeOpacity=".42" strokeDasharray="2 6"/>
        <text x="366" y="310" fill="#B8D9D4" fontSize="8" fontFamily="Inter, sans-serif" letterSpacing="1.5">MEMORY ENGINE</text>
        <motion.circle r="3" fill="#B7FFF1" animate={reduce ? { cx: 266, cy: 186, opacity: 1 } : { cx: [176, 266, 332], cy: [136, 164, 209], opacity: [0, 1, 0] }} transition={reduce ? { duration: 0 } : { duration: 2.8, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" }}/>
        <motion.circle r="2.5" fill="#A5DBFF" animate={reduce ? { cx: 537, cy: 178, opacity: 1 } : { cx: [466, 537, 624], cy: [209, 174, 136], opacity: [0, 1, 0] }} transition={reduce ? { duration: 0 } : { duration: 3.3, repeat: Infinity, repeatDelay: 1.1, delay: .7, ease: "easeInOut" }}/>
        <motion.circle r="2.5" fill="#C0F9E9" animate={reduce ? { cx: 540, cy: 275, opacity: 1 } : { cx: [466, 540, 624], cy: [234, 270, 303], opacity: [0, 1, 0] }} transition={reduce ? { duration: 0 } : { duration: 3.1, repeat: Infinity, repeatDelay: 1.4, delay: 1.3, ease: "easeInOut"}}/>
      </svg>
      <div className="engine-footnote"><span>01 / SIGNALS</span><span>02 / PERSISTENT CONTEXT</span><span>03 / ASSISTED RESPONSE</span></div>
    </div>
  );
}
