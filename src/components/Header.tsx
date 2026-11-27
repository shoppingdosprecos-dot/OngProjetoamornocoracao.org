import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { APP_LOGO_URL } from '../types/aid';

export type ActiveSection = 'inicio' | 'solicitar' | 'meus-pedidos' | 'painel-ong';

interface HeaderProps {
  activeView: ActiveSection;
  onNavigate: (view: ActiveSection, anchorId?: string) => void;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activeView,
  onNavigate,
  user,
  isAdmin,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: ActiveSection, anchorId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0B] text-white border-b border-white/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Wordmark + Emblem */}
        <button
          type="button"
          onClick={() => handleLinkClick('inicio')}
          className="flex items-center gap-2.5 text-left font-editorial text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-[#FF5C72] transition-colors"
        >
          <img
            src={APP_LOGO_URL}
            alt="Emblema PANC"
            className="w-8 h-8 rounded-full object-cover border border-[#D90429] shrink-0"
          />
          <span>Projeto Amor no Coração</span>
        </button>

        {/* Zone 2: 4-5 Concise Single-Line Navigation Links */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-zinc-300"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('inicio', 'programas')}
            className="hover:text-white hover:underline underline-offset-4 decoration-[#D90429] transition-colors whitespace-nowrap shrink-0"
          >
            Equipamentos 3D
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('inicio', 'como-funciona')}
            className="hover:text-white hover:underline underline-offset-4 decoration-[#D90429] transition-colors whitespace-nowrap shrink-0"
          >
            Como Funciona
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('solicitar')}
            className={`hover:text-white hover:underline underline-offset-4 decoration-[#D90429] transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'solicitar' ? 'text-[#FF5C72] underline' : ''
            }`}
          >
            Solicitar Ajuda
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('meus-pedidos')}
            className={`hover:text-white hover:underline underline-offset-4 decoration-[#D90429] transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'meus-pedidos' ? 'text-[#FF5C72] underline' : ''
            }`}
          >
            Meus Pedidos
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('painel-ong')}
              className={`hover:text-white hover:underline underline-offset-4 decoration-[#D90429] transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'painel-ong' ? 'text-[#FF5C72] underline' : ''
              }`}
            >
              Painel ONG
            </button>
          )}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Conectado como ${user.email ?? 'usuário'}. Clique para sair.`}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg border border-white/25 bg-white/10 text-sm font-medium text-white hover:bg-white hover:text-[#0A0A0B] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Sair da Conta
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#D90429] text-white text-sm font-semibold hover:bg-[#B80322] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Entrar com Google
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            className="lg:hidden w-11 h-11 rounded-lg border border-white/20 bg-white/5 flex items-center justify-center text-white hover:bg-white/15 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/15 bg-[#0A0A0B] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLinkClick('inicio', 'programas')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-white hover:bg-white/10 transition-colors"
          >
            Equipamentos 3D
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('inicio', 'como-funciona')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-white hover:bg-white/10 transition-colors"
          >
            Como Funciona
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('solicitar')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-white hover:bg-white/10 transition-colors"
          >
            Solicitar Ajuda
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('meus-pedidos')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-white hover:bg-white/10 transition-colors"
          >
            Meus Pedidos
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('painel-ong')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-[#FF5C72] hover:bg-white/10 transition-colors"
            >
              Painel ONG
            </button>
          )}
          <div className="pt-2 border-t border-white/15">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full px-4 py-3 rounded-lg border border-white/25 bg-white/10 text-sm font-medium text-white"
              >
                Sair ({user.displayName || user.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignIn();
                }}
                className="w-full px-4 py-3 rounded-lg bg-[#D90429] text-white text-sm font-semibold"
              >
                Entrar com Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
