import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import SplashScreen from "./SplashScreen";

// This variable lives in the file's memory scope.
// It survives component unmounts but resets on a fresh browser reload.
let hasPlayedSplashGlobal = false;

export default function AuthTransition({ children }) {
  // If it already played once, default the state to false immediately
  const [showSplash, setShowSplash] = useState(!hasPlayedSplashGlobal);

  useEffect(() => {
    // If it has already played, do nothing
    if (hasPlayedSplashGlobal) return;

    const timer = setTimeout(() => {
      setShowSplash(false);
      hasPlayedSplashGlobal = true; // Mark it as completed
    }, 3600);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <AnimatePresence>
        {showSplash && <SplashScreen />}
      </AnimatePresence>

      {!showSplash && children}
    </>
  );
}