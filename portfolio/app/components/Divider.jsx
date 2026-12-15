import { motion } from "framer-motion";

// A plain hairline that draws in once when it scrolls into view.
export function Divider() {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }}
      className="my-14 h-px w-full origin-left bg-white/[0.07] md:my-20"
    />
  );
}

export default Divider;
