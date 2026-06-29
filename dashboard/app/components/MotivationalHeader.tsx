"use client";

import { useState, useEffect } from "react";

const PHRASES = [
  "Every Loom is a door. Keep knocking.",
  "Operators don't wait for momentum. They create it.",
  "Consistency beats intensity. Show up.",
  "Your future client is waiting for your outreach.",
  "One more Loom could change everything.",
  "Work like today is day one. Think like year five.",
  "You're not behind. You're just warming up.",
  "The pipeline fills itself when you stay relentless.",
  "Small actions, compounded daily, build empires.",
  "The grind is a choice. You're choosing right.",
];

export default function MotivationalHeader() {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  // Pick a random phrase on mount (client-side only to avoid hydration mismatch).
  useEffect(() => {
    setIdx(Math.floor(Math.random() * PHRASES.length));
  }, []);

  // Rotate every 8 seconds with a fade-out → swap → fade-in.
  useEffect(() => {
    const timer = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx((i) => (i + 1) % PHRASES.length);
        setVisible(true);
      }, 350);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mb-1">
      <p
        className="text-2xl font-bold leading-snug transition-opacity duration-300"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {PHRASES[idx]}
      </p>
    </div>
  );
}
