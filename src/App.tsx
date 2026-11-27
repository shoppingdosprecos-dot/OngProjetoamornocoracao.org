import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowRight, Heart, Type } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CategoryCatalog } from './components/CategoryCatalog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ActiveSection, Header } from './components/Header';
import { HeroHeartScene } from './components/HeroHeartScene';
import { MyRequestsView } from './components/MyRequestsView';
import {
  OfflineIndicator,
  PWAInstallBannerButton,
  PWAInstallSection,
} from './components/PWAInstallSection';
import { RequestForm } from './components/RequestForm';
import {
  FacebookIcon,
  InstagramIcon,
  SocialConnectSection,
} from './components/SocialConnectSection';
import { auth, signInWithGoogle, signOutAccount } from './lib/firebase';
import { subscribeAllRequests, subscribeUserRequests } from './services/requestsService';
import {
  ADMIN_EMAIL,
  AidCategoryId,
  AidRequestRecord,
  APP_LOGO_URL,
  HERO_IMAGE_URL,
} from './types/aid';

function MissionPhoto({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full min-h-[280px] bg-zinc-100 flex flex-col items-center justify-center p-8 text-center">
        <Heart className="w-10 h-10 text-[#D90429] mb-3" aria-hidden="true" />
        <p className="font-editorial text-xl text-[#0A0A0B]">Projeto Amor no Coração</p>
        <p className="text-sm text-zinc-600 mt-1">Acolhimento solidário em saúde e mobilidade</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

function AppContent() {
  const [activeView, setActiveView] = useState<ActiveSection>('inicio');
  const [selectedCategory, setSelectedCategory] = useState<AidCategoryId>('cadeira_rodas');
  const [editingRecord, setEditingRecord] = useState<AidRequestRecord | null>(null);
  const [largeFont, setLargeFont] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const [myRequests, setMyRequests] = useState<AidRequestRecord[]>([]);
  const [loadingMyRequests, setLoadingMyRequests] = useState(false);
  const [myRequestsError, setMyRequestsError] = useState('');

  const [allRequests, setAllRequests] = useState<AidRequestRecord[]>([]);
  const [loadingAllRequests, setLoadingAllRequests] = useState(false);
  const [allRequestsError, setAllRequestsError] = useState('');

  const isAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    const htmlEl = document.documentElement;
    if (largeFont) {
      htmlEl.classList.add('a11y-large');
    } else {
      htmlEl.classList.remove('a11y-large');
    }
  }, [largeFont]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setMyRequests([]);
      setLoadingMyRequests(false);
      return;
    }

    setLoadingMyRequests(true);
    setMyRequestsError('');
    const unsubscribe = subscribeUserRequests(
      user.uid,
      (items) => {
        setMyRequests(items);
        setLoadingMyRequests(false);
      },
      (err) => {
        setMyRequestsError(err.message);
        setLoadingMyRequests(false);
      }
    );
    return () => unsubscribe();
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAllRequests([]);
      setLoadingAllRequests(false);
      return;
    }

    setLoadingAllRequests(true);
    setAllRequestsError('');
    const unsubscribe = subscribeAllRequests(
      (items) => {
        setAllRequests(items);
        setLoadingAllRequests(false);
      },
      (err) => {
        setAllRequestsError(err.message);
        setLoadingAllRequests(false);
      }
    );
    return () => unsubscribe();
  }, [authReady, user, isAdmin]);

  const handleSignIn = async (): Promise<User | null> => {
    setAuthError('');
    try {
      const credential = await signInWithGoogle();
      return credential.user;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível concluir o login Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Falha ao entrar com Google. Verifique se pop-ups estão liberados.');
      }
      return null;
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    if (activeView === 'painel-ong') {
      setActiveView('inicio');
    }
  };

  const handleNavigate = (view: ActiveSection, anchorId?: string) => {
    setActiveView(view);
    if (view !== 'solicitar') {
      setEditingRecord(null);
    }

    if (anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectCategoryAndOpenForm = (categoryId: AidCategoryId) => {
    setSelectedCategory(categoryId);
    setEditingRecord(null);
    setActiveView('solicitar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditRequest = (record: AidRequestRecord) => {
    setSelectedCategory(record.category);
    setEditingRecord(record);
    setActiveView('solicitar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0A0A0B]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        user={user}
        isAdmin={isAdmin}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {authError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900"
          >
            {authError}
          </div>
        </div>
      )}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activeView === 'inicio' && (
            <motion.div
              key="view-inicio"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {/* Operational & Accessibility Ribbon */}
              <div className="border-b border-zinc-200 bg-[#F5F5F7]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
                  <p>
                    ONG Projeto Amor no Coração (PANC) · Instagram e Facebook{' '}
                    <a
                      href="https://www.instagram.com/projetoamornocoracao/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#D90429] hover:underline"
                    >
                      @projetoamornocoracao
                    </a>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleNavigate('inicio', 'baixar-app')}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-[#0A0A0B] hover:bg-[#0A0A0B] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      Baixar App
                    </button>
                    <button
                      type="button"
                      onClick={() => setLargeFont((prev) => !prev)}
                      aria-pressed={largeFont}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-[#0A0A0B] hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Type className="w-3.5 h-3.5 text-[#D90429]" aria-hidden="true" />
                      {largeFont ? 'Texto Padrão' : 'Aumentar Letra'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Crisp White & Obsidian Black Editorial-3D Hero Stage */}
              <section className="bg-white text-[#0A0A0B] py-12 sm:py-16 lg:py-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="lg:col-span-6 flex flex-col justify-center space-y-7"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={APP_LOGO_URL}
                          alt="Emblema oficial Projeto Amor no Coração PANC"
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#D90429] shadow-lg shrink-0"
                        />
                        <div className="space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D90429]">
                            PANC · Projeto Amor no Coração
                          </p>
                          <p className="text-sm font-medium text-zinc-600">
                            Transformando vidas com amor e solidariedade
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h1 className="text-[clamp(2.2rem,3.8vw,3.55rem)] font-semibold leading-[1.06] tracking-tight text-[#0A0A0B] text-balance">
                          Mobilidade, cuidado e dignidade em cada entrega
                        </h1>
                        <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                          Solicite gratuitamente cadeiras de rodas, cadeiras higiênicas, muletas, andadores, camas hospitalares, tipóias, botas ortopédicas, próteses de perna sob medida, fraldas geriátricas ou medicações.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3.5">
                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleNavigate('solicitar')}
                          className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] transition-colors min-h-[48px] whitespace-nowrap shrink-0 shadow-sm"
                        >
                          Solicitar Auxílio Agora
                          <ArrowRight
                            className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                            aria-hidden="true"
                          />
                        </motion.button>
                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleNavigate('meus-pedidos')}
                          className="inline-flex items-center justify-center px-5 py-3.5 rounded-xl border border-[#0A0A0B] bg-white text-sm font-semibold text-[#0A0A0B] hover:bg-[#0A0A0B] hover:text-white transition-colors min-h-[48px] whitespace-nowrap shrink-0"
                        >
                          Meus Pedidos
                        </motion.button>
                        <PWAInstallBannerButton variant="light" />
                      </div>

                      {/* Direct Official Social Strip */}
                      <div className="pt-4 border-t border-zinc-200 flex flex-wrap items-center gap-5 text-xs text-zinc-600">
                        <span className="font-medium text-[#0A0A0B]">Redes oficiais:</span>
                        <a
                          href="https://www.instagram.com/projetoamornocoracao/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#0A0A0B] hover:text-[#D90429] transition-colors"
                        >
                          <InstagramIcon className="w-4 h-4 text-[#D90429]" />
                          <span>Instagram @projetoamornocoracao</span>
                        </a>
                        <a
                          href="https://www.facebook.com/projetoamornocoracao/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#0A0A0B] hover:text-[#D90429] transition-colors"
                        >
                          <FacebookIcon className="w-4 h-4 text-[#0A0A0B]" />
                          <span>Facebook @projetoamornocoracao</span>
                        </a>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="lg:col-span-6"
                    >
                      <HeroHeartScene />
                    </motion.div>
                  </div>

                  {/* Obsidian Black 4-Column Quick Summary Strip */}
                  <div className="bg-[#0A0A0B] text-white rounded-2xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 border border-black">
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-1.5 sm:border-r sm:border-white/15 sm:pr-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#FF5C72]">
                        Mobilidade & Ortopedia
                      </p>
                      <p className="text-base font-semibold text-white">
                        Cadeiras, Muletas, Camas, Tipóias e Botas
                      </p>
                      <p className="text-xs text-zinc-400">
                        Nome, endereço, telefone, peso e foto RG frente
                      </p>
                    </motion.div>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-1.5 lg:border-r lg:border-white/15 lg:pr-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#FF5C72]">
                        Prótese Sob Medida
                      </p>
                      <p className="text-base font-semibold text-white">
                        Prótese de Perna Personalizada
                      </p>
                      <p className="text-xs text-zinc-400">
                        Nome, telefone e tempo de amputação
                      </p>
                    </motion.div>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-1.5 sm:border-r sm:border-white/15 sm:pr-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#FF5C72]">
                        Higiene & Conforto
                      </p>
                      <p className="text-base font-semibold text-white">
                        Fraldas Geriátricas (P ao XG)
                      </p>
                      <p className="text-xs text-zinc-400">
                        Nome, endereço, telefone e tamanho da fralda
                      </p>
                    </motion.div>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-1.5"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#FF5C72]">
                        Farmácia Solidária
                      </p>
                      <p className="text-base font-semibold text-white">
                        Medicações com Receita
                      </p>
                      <p className="text-xs text-zinc-400">
                        Nome, endereço e foto da receita atualizada
                      </p>
                    </motion.div>
                  </div>
                </div>
              </section>

              <CategoryCatalog onSelectCategory={handleSelectCategoryAndOpenForm} />

              {/* How It Works & Mission Section */}
              <section id="como-funciona" className="py-16 sm:py-20 border-t border-zinc-200 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="lg:col-span-6 flex flex-col justify-center space-y-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D90429]">
                        02 · Transparência no Atendimento
                      </p>
                      <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A0A0B] text-balance">
                        Como funciona o pedido passo a passo
                      </h2>
                      <p className="text-base text-zinc-600 leading-relaxed">
                        Nosso atendimento combina acolhimento humano com organização digital para que cada cadeira de rodas, cama hospitalar, tipóia, bota ortopédica, prótese, fralda ou medicamento chegue rápido a quem precisa.
                      </p>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="lg:col-span-6 rounded-2xl overflow-hidden border border-zinc-200 min-h-[260px]"
                    >
                      <MissionPhoto
                        src={HERO_IMAGE_URL}
                        alt="Voluntária da ONG Projeto Amor no Coração acolhendo paciente em cadeira de rodas no centro comunitário"
                      />
                    </motion.div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="p-6 rounded-2xl bg-[#F5F5F7] border border-zinc-200 space-y-3"
                    >
                      <span className="font-mono text-sm font-bold text-[#D90429]">01.</span>
                      <h3 className="text-xl font-semibold text-[#0A0A0B]">
                        Escolha o item e preencha os dados
                      </h3>
                      <p className="text-sm text-zinc-600 leading-relaxed">
                        Selecione o equipamento, prótese, tipóia, bota, fralda ou medicação. O formulário exibe apenas os campos e fotos exigidos para aquele atendimento.
                      </p>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="p-6 rounded-2xl bg-[#0A0A0B] text-white border border-black space-y-3"
                    >
                      <span className="font-mono text-sm font-bold text-[#FF5C72]">02.</span>
                      <h3 className="text-xl font-semibold text-white">
                        Receba seu código de protocolo
                      </h3>
                      <p className="text-sm text-zinc-300 leading-relaxed">
                        Ao concluir o envio com sua conta Google, seu pedido recebe um protocolo único e entra diretamente na fila da equipe da ONG.
                      </p>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="p-6 rounded-2xl bg-[#F5F5F7] border border-zinc-200 space-y-3"
                    >
                      <span className="font-mono text-sm font-bold text-[#D90429]">03.</span>
                      <h3 className="text-xl font-semibold text-[#0A0A0B]">
                        Acompanhe a análise e a entrega
                      </h3>
                      <p className="text-sm text-zinc-600 leading-relaxed">
                        Consulte em tempo real na aba Meus Pedidos se o auxílio está em análise, aprovado ou se há alguma pendência de documento.
                      </p>
                    </motion.div>
                  </div>
                </div>
              </section>

              <PWAInstallSection />

              <SocialConnectSection />
            </motion.div>
          )}

          {activeView === 'solicitar' && (
            <motion.section
              key="view-solicitar"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-10 sm:py-14 bg-[#F5F5F7] min-h-[75vh]"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D90429]">
                      {editingRecord ? 'Atualização de Cadastro' : 'Portal de Solicitação'}
                    </p>
                    <h2 className="text-3xl font-semibold text-[#0A0A0B]">
                      {editingRecord
                        ? `Editar pedido ${editingRecord.protocolCode}`
                        : 'Solicitar Auxílio na ONG'}
                    </h2>
                    <p className="text-sm text-zinc-600">
                      Preencha os campos com atenção. Em celulares, você pode fotografar o RG ou a receita na hora.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLargeFont((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-[#0A0A0B] hover:bg-zinc-100 self-start sm:self-auto"
                  >
                    <Type className="w-3.5 h-3.5 text-[#D90429]" aria-hidden="true" />
                    {largeFont ? 'Texto Padrão' : 'Aumentar Letra'}
                  </button>
                </div>

                <RequestForm
                  selectedCategory={selectedCategory}
                  onChangeCategory={(cat) => setSelectedCategory(cat)}
                  user={user}
                  onRequestGoogleSignIn={handleSignIn}
                  editingRecord={editingRecord}
                  onCancelEdit={() => {
                    setEditingRecord(null);
                    setActiveView('meus-pedidos');
                  }}
                  onSubmitted={(_record, isEdit) => {
                    if (isEdit) {
                      setEditingRecord(null);
                    }
                  }}
                />
              </div>
            </motion.section>
          )}

          {activeView === 'meus-pedidos' && (
            <motion.div
              key="view-meus-pedidos"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-[#F5F5F7] min-h-[75vh]"
            >
              <MyRequestsView
                user={user}
                requests={myRequests}
                loading={loadingMyRequests}
                error={myRequestsError}
                onSignIn={() => void handleSignIn()}
                onStartNewRequest={() => handleNavigate('solicitar')}
                onEditRequest={handleEditRequest}
              />
            </motion.div>
          )}

          {activeView === 'painel-ong' && isAdmin && (
            <motion.div
              key="view-painel-ong"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-[#F5F5F7] min-h-[75vh]"
            >
              <AdminDashboardView
                requests={allRequests}
                loading={loadingAllRequests}
                error={allRequestsError}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <OfflineIndicator />

      <footer className="border-t border-white/10 bg-[#0A0A0B] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-zinc-400">
          <div className="flex items-center gap-3.5">
            <img
              src={APP_LOGO_URL}
              alt="Logo Projeto Amor no Coração PANC"
              className="w-12 h-12 rounded-full object-cover border border-[#D90429] shrink-0"
            />
            <div className="space-y-1">
              <p className="font-editorial text-base font-semibold text-white">
                ONG Projeto Amor no Coração — PANC
              </p>
              <p>
                Transformando vidas com amor e solidariedade.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://www.instagram.com/projetoamornocoracao/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#FF5C72] transition-colors"
            >
              <InstagramIcon className="w-4 h-4 text-[#EF233C]" />
              <span>@projetoamornocoracao</span>
            </a>
            <a
              href="https://www.facebook.com/projetoamornocoracao/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#FF5C72] transition-colors"
            >
              <FacebookIcon className="w-4 h-4 text-white" />
              <span>/projetoamornocoracao</span>
            </a>
            <span className="hidden sm:inline text-zinc-700" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('inicio', 'programas')}
              className="hover:text-white transition-colors"
            >
              Equipamentos 3D
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('inicio', 'baixar-app')}
              className="hover:text-white transition-colors"
            >
              Baixar App
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('solicitar')}
              className="hover:text-white transition-colors"
            >
              Solicitar Ajuda
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('meus-pedidos')}
              className="hover:text-white transition-colors"
            >
              Meus Pedidos
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppContent />
      </MotionConfig>
    </ErrorBoundary>
  );
}
