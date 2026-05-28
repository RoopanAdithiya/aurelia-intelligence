import { motion } from "framer-motion";

export default function SplashScreen() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8,
        ease: "easeInOut"
       }}
      className="
        fixed
        inset-0
        z-50
        flex
        items-center
        justify-center
        overflow-hidden
        bg-zinc-950
      "
    >
      {/* Subtle center glow */}
      <div
        className="
          absolute
          inset-0
          bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.04),transparent_65%)]
        "
      />

      {/* Vertical line */}
      <div
        className="
          absolute
          left-1/2
          top-0
          h-full
          w-px
          -translate-x-1/2
          bg-zinc-900
        "
      />

      {/* Horizontal line */}
      <div
        className="
          absolute
          left-0
          top-1/2
          h-px
          w-full
          -translate-y-1/2
          bg-zinc-900
        "
      />

      {/* Content */}
      <div className="relative z-10 text-center">
        <motion.h1
          initial={{
            opacity: 0,
            y: 10,
            filter: "blur(10px)",
          }}
          animate={{
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
          }}
          transition={{
            duration: 1,
            ease: "easeOut",
          }}
          className="
            font-serif
            text-6xl
            tracking-tight
            text-zinc-100
          "
        >
          AURELIA
        </motion.h1>

        <motion.p
          initial={{
            opacity: 0,
            y: 8,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.4,
            duration: 0.8,
          }}
          className="
            mt-4
            font-mono
            text-[11px]
            uppercase
            tracking-[0.28em]
            text-zinc-600
          "
        >
          semantic document intelligence
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            delay: 1,
            duration: 0.6,
          }}
          className="
            mt-10
            flex
            items-center
            justify-center
            gap-2
            font-mono
            text-[10px]
            uppercase
            tracking-[0.2em]
            text-zinc-700
          "
        >
          <div className="h-1 w-1 rounded-full bg-amber-400/70" />
          secure workspace initialized
        </motion.div>
      </div>
    </motion.div>
  );
}