import { motion } from "motion/react";
import { ReactNode } from "react";
import clerkIcon from "../../assets/clerkicon.svg";
import javascriptIcon from "../../assets/javascripticon.svg";

interface TechLogoProps {
  name: string;
  icon: ReactNode;
  color: string;
  key?: number | string;
}

const TechLogo = ({ name, icon, color }: TechLogoProps) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    whileHover={{ y: -2 }}
    className="flex flex-col items-center gap-3 transition-all duration-300 group"
  >
    <div className={`w-12 h-12 flex items-center justify-center transition-colors ${color}`}>
      {icon}
    </div>
    <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-400 group-hover:text-zinc-600 transition-colors">
      {name}
    </span>
  </motion.div>
);

export default function TechStack() {
  const techs = [
    {
      name: "React",
      color: "text-[#61DAFB]",
      icon: (
        <svg viewBox="-11.5 -10.23174 23 20.46348" fill="none" stroke="currentColor" strokeWidth="1" className="w-10 h-10">
          <circle r="2.05" fill="currentColor" stroke="none" />
          <g stroke="currentColor">
            <ellipse rx="11" ry="4.2" />
            <ellipse rx="11" ry="4.2" transform="rotate(60)" />
            <ellipse rx="11" ry="4.2" transform="rotate(120)" />
          </g>
        </svg>
      ),
    },
    {
      name: "JavaScript",
      color: "",
      icon: (
        <img src={javascriptIcon} alt="JavaScript" className="w-8 h-8 object-contain" />
      ),
    },
    {
      name: "Node.js",
      color: "text-[#339933]",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
          <path d="M12 2L4.5 6.5v11L12 22l7.5-4.5v-11L12 2z" />
          <path d="M12 22V12" />
          <path d="M12 12l7.5-4.5" />
          <path d="M12 12L4.5 7.5" />
        </svg>
      ),
    },
    {
      name: "Express",
      color: "text-[#000000]",
      icon: (
        <div className="font-bold text-xl tracking-tighter italic">ex</div>
      ),
    },
    {
      name: "MongoDB",
      color: "text-[#47A248]",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
          <path d="M12 2c0 0-4 4-4 10s4 10 4 10 4-4 4-10-4-10-4-10z" />
          <path d="M12 22V2" />
        </svg>
      ),
    },
    {
      name: "Socket.io",
      color: "text-[#010101]",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a10 10 0 0 1 10 10" />
          <path d="M12 12L19 5" />
        </svg>
      ),
    },
    {
      name: "Clerk",
      color: "",
      icon: (
        <img src={clerkIcon} alt="Clerk" className="w-8 h-8 object-contain" />
      ),
    },
    {
      name: "React Flow",
      color: "text-[#FF0072]",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
          <rect x="2" y="2" width="6" height="6" rx="1" />
          <rect x="16" y="16" width="6" height="6" rx="1" />
          <path d="M8 5h4v14h4" />
        </svg>
      ),
    },
    {
      name: "Tailwind",
      color: "text-[#06B6D4]",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
          <path d="M12.001 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624C13.666 10.618 15.027 12 18.001 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C16.337 6.182 14.976 4.8 12.001 4.8zm-6 7.2c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624 1.177 1.194 2.538 2.576 5.512 2.576 3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C10.337 13.382 8.976 12 6.001 12z" />
        </svg>
      ),
    },
    {
      name: "Axios",
      color: "text-[#5A29E4]",
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
          <path d="M11.5 2L2 20h4.5l1.5-3h8l1.5 3H22L12.5 2h-1zM8.75 14l2.75-5.5 2.75 5.5h-5.5z" />
        </svg>
      ),
    },
    {
      name: "Zustand",
      color: "text-[#443E38]",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
          <path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9z" />
          <path d="M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
        </svg>
      ),
    },
  ];

  return (
    <section className="w-full bg-blue-100 py-8 md:py-12 border-y border-zinc-200/60">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
            Engineered for speed and scale
          </p>
        </div>
        
        <div className="flex flex-wrap justify-center items-center gap-12 md:gap-15">
          {techs.map((tech, i) => (
            <TechLogo key={i} name={tech.name} icon={tech.icon} color={tech.color} />
          ))}
        </div>
      </div>
    </section>
  );
}
