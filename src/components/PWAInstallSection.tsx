import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { APP_LOGO_URL } from '../types/aid';

type GuidePlatform = 'android' | 'ios' | 'desktop' | null;

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#0A0A0B] border border-white/20 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-[#FF5C72]" aria-hidden="true" />
      <span>Modo offline ativo — conteúdo principal disponível em cache.</span>
    </div>
  );
}

export function PWAInstallBannerButton({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState<GuidePlatform>(null);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(isIOS ? 'ios' : 'android');
  };

  const buttonClasses =
    variant === 'light'
      ? 'inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#0A0A0B]/20 bg-zinc-100 text-[#0A0A0B] text-sm font-semibold hover:bg-[#0A0A0B] hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[48px]'
      : 'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/25 bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 min-h-[42px]';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        <Download className="w-4 h-4 text-[#D90429]" aria-hidden="true" />
        Baixar Aplicativo
      </button>

      <InstallGuideModal platform={showGuide} onClose={() => setShowGuide(null)} />
    </>
  );
}

function InstallGuideModal({
  platform,
  onClose,
}: {
  platform: GuidePlatform;
  onClose: () => void;
}) {
  if (!platform) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Como instalar o aplicativo PANC"
      onClick={onClose}
    >
      <div
        className="max-w-md w-full bg-white text-[#0A0A0B] border border-zinc-200 rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={APP_LOGO_URL}
              alt="Ícone oficial Projeto Amor no Coração PANC"
              className="w-12 h-12 rounded-xl object-cover border border-zinc-200"
            />
            <div>
              <h3 className="text-lg font-semibold text-[#0A0A0B]">
                Instalar App PANC Amor
              </h3>
              <p className="text-xs text-zinc-600">
                Acesso direto pela tela inicial do seu aparelho
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar instruções"
            className="w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-[#0A0A0B] hover:bg-zinc-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {platform === 'ios' && (
          <ol className="space-y-3 text-sm text-zinc-600">
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">1.</span>
              <span>
                Abra este site no navegador <strong className="text-[#0A0A0B]">Safari</strong> do seu iPhone ou iPad.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">2.</span>
              <span>
                Toque no ícone{' '}
                <strong className="text-[#0A0A0B] inline-flex items-center gap-1">
                  <Share className="w-3.5 h-3.5" aria-hidden="true" /> Compartilhar
                </strong>{' '}
                na barra inferior ou superior.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">3.</span>
              <span>
                Role e selecione <strong className="text-[#0A0A0B]">Adicionar à Tela de Início</strong> e confirme em <strong className="text-[#0A0A0B]">Adicionar</strong>.
              </span>
            </li>
          </ol>
        )}

        {platform === 'android' && (
          <ol className="space-y-3 text-sm text-zinc-600">
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">1.</span>
              <span>
                Abra este portal no <strong className="text-[#0A0A0B]">Google Chrome</strong> do seu celular Android.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">2.</span>
              <span>
                Toque no menu de <strong className="text-[#0A0A0B]">três pontos (⋮)</strong> no canto superior direito.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">3.</span>
              <span>
                Escolha <strong className="text-[#0A0A0B]">Instalar aplicativo</strong> ou <strong className="text-[#0A0A0B]">Adicionar à tela inicial</strong>.
              </span>
            </li>
          </ol>
        )}

        {platform === 'desktop' && (
          <ol className="space-y-3 text-sm text-zinc-600">
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">1.</span>
              <span>
                No <strong className="text-[#0A0A0B]">Google Chrome</strong> ou <strong className="text-[#0A0A0B]">Microsoft Edge</strong>, olhe no canto direito da barra de endereço.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">2.</span>
              <span>
                Clique no ícone de <strong className="text-[#0A0A0B]">Instalar PANC Amor</strong> (ou abra o menu ⋮ e clique em Instalar).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#D90429]">3.</span>
              <span>
                O aplicativo abrirá em janela própria com o ícone oficial da ONG na sua área de trabalho.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#D90429] transition-colors"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}

export function PWAInstallSection() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guidePlatform, setGuidePlatform] = useState<GuidePlatform>(null);
  const [installedNow, setInstalledNow] = useState(false);

  const handleDirectInstall = async (fallbackPlatform: GuidePlatform) => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setInstalledNow(true);
        return;
      }
    }
    setGuidePlatform(fallbackPlatform);
  };

  return (
    <section id="baixar-app" className="py-16 sm:py-20 border-t border-white/10 bg-[#0A0A0B] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-5"
          >
            <div className="p-3 rounded-[2rem] bg-white/5 border border-[#D90429]/50 shadow-2xl">
              <img
                src={APP_LOGO_URL}
                alt="Ícone oficial do aplicativo Projeto Amor no Coração PANC"
                className="w-40 h-40 sm:w-48 sm:h-48 rounded-[1.5rem] object-cover"
              />
            </div>
            <p className="text-xs text-zinc-400">
              Ícone oficial na tela inicial · Leve, gratuito e sem ocupar memória
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF5C72]">
                Aplicativo Oficial no Seu Aparelho
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white text-balance">
                Baixe o aplicativo Projeto Amor no Coração
              </h2>
              <p className="text-base text-zinc-300 leading-relaxed max-w-2xl">
                Instale o aplicativo web oficial (PWA) diretamente no seu celular Android, iPhone ou computador para solicitar equipamentos, fotografar receitas e acompanhar seus protocolos com um toque.
              </p>
            </div>

            {isInstalled || installedNow ? (
              <div className="inline-flex items-center gap-3 px-5 py-4 rounded-2xl bg-emerald-950/60 border border-emerald-400/40 text-sm text-emerald-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>
                  O aplicativo PANC Amor já está instalado e pronto para uso neste dispositivo.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <motion.button
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => void handleDirectInstall('android')}
                  className="p-4 rounded-xl bg-[#D90429] hover:bg-[#B80322] text-white text-left space-y-2 transition-colors min-h-[104px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <Smartphone className="w-5 h-5" aria-hidden="true" />
                    <Download className="w-4 h-4 opacity-90" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold">
                      {isInstallable && !isIOS ? 'Instalar Agora' : 'Baixar para Android'}
                    </span>
                    <span className="block text-xs text-white/85">
                      Google Chrome · Instalação direta
                    </span>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setGuidePlatform('ios')}
                  className="p-4 rounded-xl bg-white/5 hover:bg-white/15 border border-white/20 text-white text-left space-y-2 transition-colors min-h-[104px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <Share className="w-5 h-5 text-[#FF5C72]" aria-hidden="true" />
                    <Download className="w-4 h-4 opacity-80" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold">Baixar no iPhone (iOS)</span>
                    <span className="block text-xs text-zinc-300">
                      Safari · Tela de Início
                    </span>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => void handleDirectInstall('desktop')}
                  className="p-4 rounded-xl bg-white/5 hover:bg-white/15 border border-white/20 text-white text-left space-y-2 transition-colors min-h-[104px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <Monitor className="w-5 h-5 text-[#FF5C72]" aria-hidden="true" />
                    <Download className="w-4 h-4 opacity-80" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold">Instalar no Computador</span>
                    <span className="block text-xs text-zinc-300">
                      Windows, Mac ou Linux
                    </span>
                  </div>
                </motion.button>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      <InstallGuideModal platform={guidePlatform} onClose={() => setGuidePlatform(null)} />
    </section>
  );
}
