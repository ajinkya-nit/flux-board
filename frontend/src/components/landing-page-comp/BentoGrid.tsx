import { motion } from "motion/react";
import { MousePointer2, Layout, Type, Square, StickyNote, Move, ZoomIn } from "lucide-react";
import { ReactNode, useMemo } from "react";

const FeatureCard = ({ 
  children, 
  className = "", 
  title, 
  description,
  dark = false 
}: { 
  children: ReactNode; 
  className?: string; 
  title: string; 
  description: string;
  dark?: boolean;
}) => (
  <motion.div
    whileHover={{ y: -5 }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className={`relative overflow-hidden rounded-3xl border p-8 flex flex-col gap-6 ${
      dark 
        ? "bg-zinc-900 border-zinc-800 text-white" 
        : "bg-white border-zinc-200 text-zinc-900"
    } ${className}`}
  >
    <div className="relative z-10">
      <h3 className="text-2xl font-semibold tracking-tight mb-2">{title}</h3>
      <p className={`text-sm leading-relaxed ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
        {description}
      </p>
    </div>
    <div className="flex-1 relative min-h-[200px]">
      {children}
    </div>
  </motion.div>
);

const Cursor = ({ name, color, x, y, delay = 0 }: { name: string; color: string; x: string; y: string; delay?: number }) => {
  const randomPath = useMemo(() => ({
    x: [x, ...Array.from({ length: 4 }, () => `${Math.floor(Math.random() * 80 + 10)}%`), x],
    y: [y, ...Array.from({ length: 4 }, () => `${Math.floor(Math.random() * 60 + 20)}%`), y],
  }), [x, y]);

  return (
    <motion.div
      initial={{ left: x, top: y }}
      animate={{ 
        left: randomPath.x,
        top: randomPath.y
      }}
      transition={{ 
        duration: 10 + Math.random() * 5, 
        repeat: Infinity, 
        ease: "easeInOut",
        delay 
      }}
      className="absolute z-20 flex items-center gap-1 pointer-events-none"
    >
      <MousePointer2 className={`w-5 h-5 fill-current ${color}`} />
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium text-white ${color.replace('text-', 'bg-')}`}>
        {name}
      </span>
    </motion.div>
  );
};

const Sticky = ({ color, rotation, x, y, text }: { color: string; rotation: number; x: string; y: string; text: string }) => (
  <motion.div
    initial={{ rotate: rotation, scale: 0.9 }}
    whileHover={{ scale: 1.05, rotate: rotation + 2 }}
    className={`absolute ${x} ${y} w-32 h-32 p-4 shadow-lg flex items-center justify-center text-center text-xs font-medium text-zinc-800 ${color}`}
    style={{ transform: `rotate(${rotation}deg)` }}
  >
    {text}
  </motion.div>
);

export default function BentoGrid() {
  return (
    <section className="py-10 md:py-12 px-6 max-w-7xl mx-auto gap-8 md:gap-8 flex flex-col">
      <div className="text-center mb-8 md:mb-10">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-5xl md:text-6xl font-bold tracking-tight text-zinc-900 mb-4"
        >
          Everything you need to build the future.
        </motion.h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[300px]">
        {/* Multiplayer Magic - Hero Block */}
        <FeatureCard
          title="Multiplayer Magic"
          description="Ultra-low latency syncing via WebSockets. See your team's cursors fly across the screen and ideas snap into place in real-time."
          className="md:col-span-2 md:row-span-2"
        >
          <div className="absolute inset-0 bg-zinc-50 rounded-2xl border border-zinc-100 overflow-hidden">
            {/* Window Controls */}
            <div className="absolute top-4 left-4 flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>

            {/* Simulated Whiteboard Content */}
            <Sticky 
              color="bg-yellow-100" 
              rotation={-2} 
              x="left-[15%]" 
              y="top-[25%]" 
              text="New User Journey" 
            />
            <Sticky 
              color="bg-blue-100" 
              rotation={3} 
              x="left-[45%]" 
              y="top-[35%]" 
              text="Design System Update" 
            />
            <Sticky 
              color="bg-purple-100" 
              rotation={-1} 
              x="left-[30%]" 
              y="top-[60%]" 
              text="Q3 Roadmap" 
            />

            {/* Cursors */}
            <Cursor name="Alex" color="text-blue-500" x="15%" y="30%" delay={0} />
            <Cursor name="Sarah" color="text-pink-500" x="70%" y="40%" delay={1} />
            <Cursor name="You" color="text-indigo-600" x="40%" y="60%" delay={0.5} />
          </div>
        </FeatureCard>

        {/* Infinite Space */}
        <FeatureCard
          title="Infinite Space"
          description="Pan, zoom, and map out complex architectures without running into borders."
          className="md:col-span-1 md:row-span-1"
        >
          <div className="absolute inset-0 bg-zinc-50 rounded-2xl border border-zinc-100 overflow-hidden">
            {/* Animated Dot Grid (Parallax) */}
            <motion.div 
              animate={{ 
                x: [-20, 0, -20],
                y: [-20, 0, -20]
              }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute inset-[-100px] opacity-[0.05]" 
              style={{ 
                backgroundImage: 'radial-gradient(circle, #000 1.5px, transparent 1.5px)', 
                backgroundSize: '30px 30px' 
              }} 
            />
            
            {/* Constellation of Nodes */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div 
                animate={{ 
                  x: [0, 10, -10, 0],
                  y: [0, -10, 10, 0]
                }}
                transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-full h-full"
              >
                {/* Connection Lines (SVG) */}
                <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none">
                  <line x1="30%" y1="30%" x2="60%" y2="50%" stroke="currentColor" strokeWidth="1" />
                  <line x1="60%" y1="50%" x2="40%" y2="70%" stroke="currentColor" strokeWidth="1" />
                  <line x1="40%" y1="70%" x2="20%" y2="50%" stroke="currentColor" strokeWidth="1" />
                  <line x1="60%" y1="50%" x2="80%" y2="30%" stroke="currentColor" strokeWidth="1" />
                </svg>

                {/* Floating Nodes */}
                {[
                  { x: "30%", y: "30%", size: "w-12 h-8" },
                  { x: "60%", y: "50%", size: "w-16 h-10" },
                  { x: "40%", y: "70%", size: "w-10 h-10" },
                  { x: "80%", y: "30%", size: "w-14 h-8" },
                  { x: "20%", y: "50%", size: "w-8 h-8" },
                ].map((node, i) => (
                  <motion.div
                    key={i}
                    style={{ left: node.x, top: node.y }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${node.size} bg-white border border-zinc-200 shadow-sm rounded-lg flex items-center justify-center`}
                  >
                    <div className="w-1/2 h-1 bg-zinc-100 rounded-full" />
                  </motion.div>
                ))}
              </motion.div>
            </div>

            {/* MiniMap Visual (Enhanced) */}
            <div className="absolute bottom-4 right-4 w-24 h-24 bg-white/80 backdrop-blur-sm border border-zinc-200 shadow-lg rounded-xl p-1.5 overflow-hidden">
              <div className="w-full h-full bg-zinc-50 rounded-lg relative border border-zinc-100">
                {/* Large Map Content (Static) */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-2 left-2 w-4 h-2 bg-zinc-400 rounded-sm" />
                  <div className="absolute top-8 left-10 w-6 h-3 bg-zinc-400 rounded-sm" />
                  <div className="absolute top-14 left-4 w-4 h-4 bg-zinc-400 rounded-sm" />
                  <div className="absolute top-6 left-16 w-3 h-3 bg-zinc-400 rounded-sm" />
                  <div className="absolute top-16 left-14 w-5 h-2 bg-zinc-400 rounded-sm" />
                </div>
                
                {/* Active Viewport (Moving) */}
                <motion.div 
                  animate={{ 
                    x: [0, 10, 5, 15, 0],
                    y: [0, 5, 15, 5, 0]
                  }}
                  transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute top-4 left-4 w-8 h-6 border-2 border-indigo-500 bg-indigo-500/10 rounded-sm shadow-[0_0_10px_rgba(99,102,241,0.2)]"
                />
              </div>
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none border border-white/50 rounded-xl" />
            </div>
            
            {/* Zoom Indicator */}
            <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200 rounded-full shadow-sm">
              <ZoomIn className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-[11px] font-mono font-medium text-zinc-600">125%</span>
            </div>
          </div>
        </FeatureCard>

        {/* Frictionless Tools */}
        <FeatureCard
          title="Frictionless Tools"
          description="A sleek dock with exactly what you need, and nothing you don't."
          className="md:col-span-1 md:row-span-1"
          dark
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="bg-zinc-800 border border-zinc-700 p-2 rounded-2xl shadow-2xl flex items-center gap-1"
            >
              {[
                { icon: MousePointer2, active: true },
                { icon: StickyNote, active: false },
                { icon: Type, active: false },
                { icon: Square, active: false },
                { icon: Layout, active: false },
              ].map((tool, i) => (
                <motion.div
                  key={i}
                  whileHover={{ scale: 1.1, backgroundColor: "rgba(255,255,255,0.1)" }}
                  className={`p-2.5 rounded-xl cursor-pointer transition-colors ${
                    tool.active ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <tool.icon className="w-5 h-5" />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </FeatureCard>
      </div>
    </section>
  );
}
