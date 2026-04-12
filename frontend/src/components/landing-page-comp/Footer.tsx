import { motion } from "motion/react";
import { Globe, ArrowUpRight, Mail } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const logoFluxboard = new URL("../assets/logofluxboard.svg", import.meta.url).href;

  return (
    <footer className="w-full bg-zinc-950 text-zinc-400 py-20 px-6 overflow-hidden relative mt-10">
      {/* Background Decorative Element */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8">
          
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <div className="h-12 overflow-hidden flex items-center -ml-2">
                <img
                  src={logoFluxboard}
                  alt="FluxBoard"
                  className="h-20 w-auto brightness-0 invert"
                />
              </div>
              <p className="text-lg text-zinc-300 max-w-sm leading-relaxed">
                The infinite canvas for teams who build the future together.
              </p>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-3 space-y-6">
            <h4 className="text-xs font-mono uppercase tracking-[0.3em] text-zinc-500">Project</h4>
            <nav className="flex flex-col gap-4">
              <a 
                href="#" 
                className="group flex items-center gap-2 text-zinc-300 hover:text-white transition-colors"
              >
                Open Source 
                <ArrowUpRight className="w-3 h-3 opacity-0 -translate-y-1 translate-x-1 group-hover:opacity-100 group-hover:translate-y-0 group-hover:translate-x-0 transition-all" />
              </a>
              <a href="#" className="text-zinc-300 hover:text-white transition-colors">Documentation</a>
              <a href="#" className="text-zinc-300 hover:text-white transition-colors">Changelog</a>
            </nav>
          </div>

          {/* Developer Column */}
          <div className="lg:col-span-4 space-y-8 lg:text-right flex flex-col lg:items-end">
            <div className="space-y-2">
              <h4 className="text-xs font-mono uppercase tracking-[0.3em] text-zinc-500">Created By</h4>
              <p className="text-xl font-medium text-white tracking-tight">Ajinkya Jadhav</p>
            </div>

            <div className="flex items-center gap-4">
              {[
                { icon: FaGithub, href: "https://github.com/ajinkya-nit", label: "GitHub" },
                { icon: FaLinkedin, href: "https://www.linkedin.com/in/ajinkya-jadhav-37075b381/", label: "LinkedIn" },
                { icon: Globe, href: "https://www.linkedin.com/in/ajinkya-jadhav-37075b381/", label: "Portfolio" },
              ].map((social, i) => (
                <motion.a
                  key={i}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -4, scale: 1.1 }}
                  className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-700 transition-all shadow-xl"
                  title={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </motion.a>
              ))}
            </div>

            <div className="pt-4">
              <a 
                href="mailto:ajinkyajadhav.contact@gmail.com"
                className="px-6 py-2.5 bg-white text-black text-sm font-semibold rounded-full hover:bg-zinc-200 transition-colors inline-flex items-center gap-2"
              >
                <Mail className="w-4 h-4" />
                Contact Me
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-20 pt-8 border-t border-zinc-900 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs font-mono text-zinc-600 uppercase tracking-widest">
            © {currentYear} FLUXBOARD_LABS
          </p>
          <div className="flex gap-8 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
            <a href="#" className="hover:text-zinc-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-400 transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>

      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
    </footer>
  );
}
