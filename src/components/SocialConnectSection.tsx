import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

export function InstagramIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FacebookIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 21v-7.8h2.6l.4-3h-3V8.3c0-.87.24-1.46 1.5-1.46H16.6V4.16c-.28-.04-1.24-.12-2.36-.12-2.34 0-3.94 1.43-3.94 4.05v2.11H7.7v3h2.6V21h3.2z" />
    </svg>
  );
}

export function SocialConnectSection() {
  return (
    <section className="py-16 sm:py-20 border-t border-zinc-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl space-y-3"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D90429]">
            03 · Redes Sociais Oficiais
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A0A0B] text-balance">
            Acompanhe nossas entregas e campanhas no @projetoamornocoracao
          </h2>
          <p className="text-base text-zinc-600 leading-relaxed">
            Compartilhe nossa corrente solidária, veja histórias reais de famílias atendidas e fique por dentro das campanhas de doação de equipamentos e medicamentos.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.a
            href="https://www.instagram.com/projetoamornocoracao/"
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="group bg-[#F5F5F7] border border-zinc-200 hover:border-[#D90429] rounded-2xl p-6 sm:p-8 flex items-center justify-between gap-6 transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#D90429] text-white flex items-center justify-center shrink-0">
                <InstagramIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-zinc-500">Instagram Oficial</p>
                <h3 className="text-xl font-semibold text-[#0A0A0B] font-sans">
                  @projetoamornocoracao
                </h3>
                <p className="text-sm text-zinc-600">
                  Registros diários de entregas, campanhas urgentes e prestação de contas.
                </p>
              </div>
            </div>
            <span className="w-10 h-10 rounded-xl border border-zinc-300 bg-white group-hover:bg-[#D90429] group-hover:text-white group-hover:border-[#D90429] flex items-center justify-center text-[#0A0A0B] transition-colors shrink-0">
              <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
            </span>
          </motion.a>

          <motion.a
            href="https://www.facebook.com/projetoamornocoracao/"
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="group bg-[#0A0A0B] text-white border border-black hover:border-[#D90429] rounded-2xl p-6 sm:p-8 flex items-center justify-between gap-6 transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-white text-[#0A0A0B] flex items-center justify-center shrink-0">
                <FacebookIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-zinc-400">Facebook Oficial</p>
                <h3 className="text-xl font-semibold text-white font-sans">
                  @projetoamornocoracao
                </h3>
                <p className="text-sm text-zinc-300">
                  Comunidade de apoiadores, eventos solidários e pontos de arrecadação.
                </p>
              </div>
            </div>
            <span className="w-10 h-10 rounded-xl border border-white/20 bg-white/10 group-hover:bg-[#D90429] group-hover:text-white group-hover:border-[#D90429] flex items-center justify-center text-white transition-colors shrink-0">
              <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
            </span>
          </motion.a>
        </div>
      </div>
    </section>
  );
}
