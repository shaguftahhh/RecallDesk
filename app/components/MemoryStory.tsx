"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowDown, MessageSquareText, Sparkles } from "lucide-react";

const chapters = [
  { step: "01", title: "A conversation starts.", text: "A customer explains the issue in their own words. Useful details begin as ordinary fragments." },
  { step: "02", title: "The context stays connected.", text: "Hindsight retains the helpful facts, preferences, and confirmed outcomes for a future conversation." },
  { step: "03", title: "The next reply knows where to begin.", text: "When the customer returns, relevant memory is retrieved before a response is drafted." },
];

export default function MemoryStory() {
  const ref = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const pathProgress = useSpring(useTransform(scrollYProgress, [0.04, 0.34, 0.68, 0.96], [0.04, 0.38, 0.72, 1]), { stiffness: 75, damping: 24, mass: 0.24 });
  const cardReveal = useTransform(scrollYProgress, [0, 0.26], [0, 160]);
  const memoryOpacity = useTransform(scrollYProgress, [0.22, 0.43, 0.7], [0.22, 1, 1]);
  const replyOpacity = useTransform(scrollYProgress, [0.57, 0.8, 0.98], [0.18, 1, 1]);

  return (
    <section className="memory-story" id="memory-story" ref={ref} aria-labelledby="memory-story-title">
      <div className="story-heading">
        <div className="story-kicker"><span/> A CUSTOMER STORY, CARRIED FORWARD</div>
        <h2 id="memory-story-title">A detail becomes context.<br/><em>Context changes the next reply.</em></h2>
        <a href="#memory-story-steps">Follow the memory flow <ArrowDown size={14}/></a>
      </div>
      <div className="story-scroll-layout" id="memory-story-steps">
        <div className="story-visual-wrap">
          <div className="story-visual" aria-label="Conversation details flow into persistent customer memory and inform a later response">
            <div className="story-visual-top"><span>RECALLDESK / MEMORY ENGINE</span><span>01 — 03</span></div>
            <svg viewBox="0 0 540 390" role="img" aria-label="Conversation signal connects to memory and a future response">
              <defs>
                <linearGradient id="storyFlow" x1="0" x2="1"><stop offset="0" stopColor="#68a7c4"/><stop offset=".52" stopColor="#83ded4"/><stop offset="1" stopColor="#a9d3ee"/></linearGradient>
                <linearGradient id="storyMemory" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#193b46"/><stop offset="1" stopColor="#233348"/></linearGradient>
                <clipPath id="storyCardReveal"><motion.rect x="42" y="91" height="77" rx="8" style={reduce ? { width: 160 } : { width: cardReveal }}/></clipPath>
              </defs>
              <path className="story-guide" d="M180 133 C252 133 236 194 286 194 S359 130 420 130"/>            
              
<motion.path className="story-flow-path" d="M180 133 C252 133 236 194 286 194 S359 130 420 130" style={{ pathLength: reduce ? 1 : pathProgress }} />

<motion.path className="story-flow-path secondary" d="M180 256 C243 256 234 203 286 194 S362 252 420 252" style={{ pathLength: reduce ? 1 : pathProgress }} />

              <path className="story-guide secondary" d="M180 256 C243 256 234 203 286 194 S362 252 420 252"/          
              <motion.path className="story-flow-path secondary" d="M180 256 C243 256 234 203 286 194 S362 252 420 252" pathLength={reduce ? 1 : pathProgress}/>
              <g clipPath="url(#storyCardReveal)"><rect x="42" y="91" width="160" height="77" rx="8" fill="#14242d" stroke="#96c8d32d"/><path d="M58 113h15v15H58z" fill="#6eafc522" stroke="#8cd4dc"/><path d="M62 119h7M62 122h6" stroke="#b2e6e7"/><text x="84" y="122" fill="#e0ebee" fontSize="11">Customer message</text><text x="58" y="146" fill="#91a5ae" fontSize="9">“The unit leaks at the base.”</text></g>
              <g className="story-signal"><circle cx="70" cy="256" r="17" fill="#15242d" stroke="#93c5d448"/><MessageSquareText x="60" y="246" width="20" height="20" color="#9ccbd3"/><text x="96" y="253" fill="#dce8e9" fontSize="10">Customer preference</text><text x="96" y="268" fill="#8da4ac" fontSize="9">Saturday morning delivery</text></g>

              <motion.g style={reduce ? { opacity: 1 } : { opacity: memoryOpacity }}>
                <rect x="219" y="156" width="135" height="77" rx="12" fill="url(#storyMemory)" stroke="#96e4dc62"/>
                <rect x="236" y="172" width="21" height="21" rx="6" fill="#79d2ce1b" stroke="#93e7dd6b"/>
                <path d="m242 182 4 4 6-8" fill="none" stroke="#b9f8ea" strokeWidth="1.4"/>
                <text x="266" y="183" fill="#e5f2ef" fontSize="10">Hindsight memory</text>
                <text x="236" y="211" fill="#9fb7b7" fontSize="8">Issue + preference retained</text>
                <circle cx="337" cy="164" r="3" fill="#b9fff1"/>
              </motion.g>

              <motion.g style={reduce ? { opacity: 1 } : { opacity: replyOpacity }}>
                <rect x="378" y="91" width="126" height="77" rx="8" fill="#172832" stroke="#9bc5df45"/>
                <Sparkles x="393" y="107" width="17" height="17" color="#9addde"/>
                <text x="417" y="119" fill="#e1ecee" fontSize="9">Contextual reply</text>
                <text x="393" y="144" fill="#9db3bc" fontSize="8">Known details, no guesswork</text>
                <circle cx="491" cy="99" r="3" fill="#9ee8dc"/>
                <rect x="378" y="213" width="126" height="77" rx="8" fill="#172832" stroke="#9bc5df24"/>
                <path d="M394 231h16v12h-16zM397 235h10M397 239h7" stroke="#83bacb" fill="none"/>
                <text x="417" y="239" fill="#e1ecee" fontSize="9">Follow-up</text>
                <text x="393" y="263" fill="#9db3bc" fontSize="8">A separate conversation</text>
              </motion.g>
              <circle className="story-center" cx="286" cy="194" r="4"/>
            </svg>
            <div className="story-visual-foot"><span><i/> CONVERSATION SIGNAL</span><span><i/> PERSISTENT MEMORY</span><span><i/> BETTER CONTEXT</span></div>
          </div>
        </div>
        <div className="story-chapters">
          {chapters.map((chapter, index) => <motion.article className="story-chapter" key={chapter.step} initial={reduce ? false : { opacity: 0.25, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : index * 0.04, ease: "easeOut" }}>
            <span>{chapter.step} / 03</span><h3>{chapter.title}</h3><p>{chapter.text}</p>
          </motion.article>)}
        </div>
      </div>
      <div className="story-endnote"><span>HINDSIGHT / LONG-TERM CUSTOMER MEMORY</span><span>RETRIEVAL HAPPENS BEFORE THE RESPONSE</span></div>
    </section>
  );
}
