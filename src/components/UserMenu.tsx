import React, { useState } from 'react';
import { motion } from 'motion/react';
import { LogIn, LogOut, Loader2, User } from 'lucide-react';
import { authClient } from '../api/auth';
import { sounds } from '../audio';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

interface UserMenuProps {
  user: SessionUser | null;
  language: string;
  onRequireAuth: () => void;
  onUserChange: (user: SessionUser | null) => void;
}

export const UserMenu: React.FC<UserMenuProps> = ({
  user,
  language,
  onRequireAuth,
  onUserChange,
}) => {
  const [signingOut, setSigningOut] = useState(false);
  const lang = language === 'tr' ? 'tr' : 'en';

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      onUserChange(null);
      sounds.playTap();
    } catch {
      // sessizce yoksay
    } finally {
      setSigningOut(false);
    }
  };

  // Giriş yapılmamışsa "Giriş Yap" butonu
  if (!user) {
    return (
      <motion.button
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          sounds.playTap();
          onRequireAuth();
        }}
        className="flex items-center gap-1.5 rounded-full border border-[#FFD700]/40 bg-[#FFD700]/10 px-3 py-1.5 text-xs font-bold text-[#FFD700] transition-colors hover:bg-[#FFD700]/20"
      >
        <LogIn size={14} />
        <span className="hidden sm:inline">{lang === 'tr' ? 'Giriş' : 'Sign In'}</span>
      </motion.button>
    );
  }

  // Giriş yapılmış: kullanıcı avatarı + çıkış
  const initials = user.name.slice(0, 2).toUpperCase();

  return (
    <div className="group relative">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#9B59B6] to-[#6B2FA0] text-xs font-bold text-white ring-2 ring-[#FFD700]/40">
          {user.image ? (
            <img src={user.image} alt={user.name} className="h-full w-full object-cover" />
          ) : (
            initials
          )}
        </div>
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          title={lang === 'tr' ? 'Çıkış yap' : 'Sign out'}
          className="rounded-full p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          {signingOut ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <LogOut size={16} />
          )}
        </button>
      </div>

      {/* Hover tooltip */}
      <div className="pointer-events-none absolute right-0 top-full z-50 mt-2 hidden whitespace-nowrap rounded-xl bg-black/90 px-3 py-2 text-xs text-white shadow-xl group-hover:block">
        <p className="flex items-center gap-1.5 font-semibold">
          <User size={12} /> {user.name}
        </p>
        <p className="mt-0.5 text-[10px] text-white/50">{user.email}</p>
      </div>
    </div>
  );
};
