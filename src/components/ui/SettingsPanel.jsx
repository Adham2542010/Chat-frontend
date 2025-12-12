import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import SlideOver from './SlideOver';
import { Palette, User, ChevronLeft, Ban, UserX } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import ThemeColorSelector from '@/components/ui/ThemeColorSelector';
import LanguageSelector from '@/components/ui/LanguageSelector';
import { AnimatePresence, motion } from 'motion/react';
import { toAbsoluteUrl, getBlockedUsers, unblockUser } from '@/services/api';
import api from '@/services/api';

// Appearance tab component
const AppearanceTab = ({ currentTheme, onThemeChange }) => {
  const { t } = useTranslation();
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">{t('settings.theme')}</div>
            <div className="text-xs text-muted-foreground">{t('settings.themeDesc')}</div>
          </div>
          <ThemeToggle />
        </div>
      </div>
      <div className="h-px bg-border" />
      <div className="space-y-2">
        <div className="text-sm font-medium">{t('settings.colorTheme')}</div>
        <div className="text-xs text-muted-foreground mb-2">{t('settings.colorThemeDesc')}</div>
        <ThemeColorSelector currentTheme={currentTheme} onThemeChange={onThemeChange} />
      </div>
      <div className="h-px bg-border" />
      <div className="space-y-2">
        <div className="text-sm font-medium">{t('settings.language')}</div>
        <div className="text-xs text-muted-foreground mb-2">{t('settings.languageDesc')}</div>
        <LanguageSelector />
      </div>
    </div>
  );
};

// Hoisted to avoid re-creation on each render (prevents input blur)
const PasswordResetForm = ({ form, errors, submitting, handleChange, onSubmitReset, passwordStrength, t }) => (
  <form onSubmit={onSubmitReset} className="space-y-3">
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">{t('settings.currentPassword')}</label>
      <input
        type="password"
        name="current"
        value={form.current}
        onChange={handleChange}
        placeholder={t('settings.currentPasswordPlaceholder')}
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`w-full px-3 py-2 rounded-md border bg-background ${errors.current ? 'border-destructive' : 'border-border'}`}
      />
      {errors.current && <p className="text-xs text-destructive">{errors.current}</p>}
    </div>

    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">{t('settings.newPassword')}</label>
      <input
        type="password"
        name="next"
        value={form.next}
        onChange={handleChange}
        placeholder={t('settings.newPasswordPlaceholder')}
        autoComplete="new-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`w-full px-3 py-2 rounded-md border bg-background ${errors.next ? 'border-destructive' : 'border-border'}`}
      />
      {/* Strength indicator */}
      <div className="flex gap-1 mt-1">
        {[1,2,3,4,5].map((lvl) => (
          <div key={lvl} className={`h-1 flex-1 rounded ${passwordStrength >= lvl ? (lvl <= 2 ? 'bg-red-500' : lvl === 3 ? 'bg-yellow-500' : 'bg-green-500') : 'bg-muted'}`} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {passwordStrength === 0 && t('passwordStrength.enter')}
        {passwordStrength === 1 && t('passwordStrength.veryWeak')}
        {passwordStrength === 2 && t('passwordStrength.weak')}
        {passwordStrength === 3 && t('passwordStrength.fair')}
        {passwordStrength === 4 && t('passwordStrength.good')}
        {passwordStrength === 5 && t('passwordStrength.strong')}
      </p>
      <p className="text-xs text-muted-foreground">{t('settings.passwordHint')}</p>
      {errors.next && <p className="text-xs text-destructive">{errors.next}</p>}
    </div>

    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">{t('settings.confirmPassword')}</label>
      <input
        type="password"
        name="confirm"
        value={form.confirm}
        onChange={handleChange}
        placeholder={t('settings.confirmPasswordPlaceholder')}
        autoComplete="new-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`w-full px-3 py-2 rounded-md border bg-background ${errors.confirm ? 'border-destructive' : 'border-border'}`}
      />
      {errors.confirm && <p className="text-xs text-destructive">{errors.confirm}</p>}
    </div>

    {errors.form && <div className="text-sm text-destructive">{errors.form}</div>}
    {form && !errors.form && null}

    <button
      type="submit"
      disabled={submitting}
      className="w-full px-3 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
    >
      {submitting ? t('settings.updating') : t('settings.updatePassword')}
    </button>
  </form>
);

const SettingsPanel = ({ open, onClose, currentTheme, onThemeChange, user, onLogout, onUnblockUser }) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const [tab, setTab] = useState('account');
  const [accountView, setAccountView] = useState('main'); // 'main', 'reset', 'blocked'

  // Reset Password state
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({ current: '', next: '', confirm: '', form: '' });
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Blocked users state
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockedLoading, setBlockedLoading] = useState(false);
  const [unblockingIds, setUnblockingIds] = useState(new Set());

  const fetchBlockedUsers = useCallback(async () => {
    setBlockedLoading(true);
    try {
      const data = await getBlockedUsers();
      const blockedIds = data.blockedUsers || [];
      // Fetch user details for each blocked user
      if (blockedIds.length > 0) {
        const userDetails = await Promise.all(
          blockedIds.map(async (id) => {
            try {
              const res = await api.get(`/users/${id}`);
              return res.data;
            } catch {
              return { _id: id, username: 'Unknown User' };
            }
          })
        );
        setBlockedUsers(userDetails);
      } else {
        setBlockedUsers([]);
      }
    } catch (error) {
      console.error('Error fetching blocked users:', error);
    } finally {
      setBlockedLoading(false);
    }
  }, []);

  const handleUnblock = async (userId) => {
    setUnblockingIds(prev => new Set([...prev, userId]));
    try {
      const res = await unblockUser(userId);
      setBlockedUsers(prev => prev.filter(u => u._id !== userId));
      // Notify parent component to update its blocked users state
      if (onUnblockUser) {
        onUnblockUser(res.blockedUsers || []);
      }
    } catch (error) {
      console.error('Error unblocking user:', error);
    } finally {
      setUnblockingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  // Fetch blocked users when viewing blocked section
  useEffect(() => {
    if (accountView === 'blocked' && open) {
      fetchBlockedUsers();
    }
  }, [accountView, open, fetchBlockedUsers]);

  const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  const handleChange = (e) => {
    const target = e.target;
    const { name, value } = target;
    // Capture caret position before state update
    const caretStart = target.selectionStart;
    const caretEnd = target.selectionEnd;

    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '', form: '' }));
    setSuccessMsg('');

    // Force refocus and restore caret if something blurs the input on re-render
    // Defer to next frame to let React commit DOM updates
    requestAnimationFrame(() => {
      if (document.activeElement !== target && target?.focus) {
        try {
          target.focus({ preventScroll: true });
          if (typeof caretStart === 'number' && typeof caretEnd === 'number' && target.setSelectionRange) {
            target.setSelectionRange(caretStart, caretEnd);
          }
        } catch (_) {}
      }
    });
  };

  const validate = () => {
    const e = { current: '', next: '', confirm: '', form: '' };
    if (!form.current) e.current = t('errors.currentPasswordRequired');
    if (!form.next) e.next = t('errors.newPasswordRequired');
    else if (!strongRegex.test(form.next)) e.next = t('errors.passwordNotStrong');
    if (!form.confirm) e.confirm = t('errors.confirmPasswordRequired');
    else if (form.next !== form.confirm) e.confirm = t('errors.passwordsDontMatch');
    setErrors(e);
    return !e.current && !e.next && !e.confirm;
  };

  const onSubmitReset = async (e) => {
    e?.preventDefault?.();
    if (!validate()) return;
    try {
      setSubmitting(true);
      setSuccessMsg('');
      setErrors((prev) => ({ ...prev, form: '' }));
      const { authService } = await import('@/services/auth');
      await authService.resetPassword(form.current, form.next);
      setSuccessMsg('Password updated successfully');
      setForm({ current: '', next: '', confirm: '' });
      // After successful update, go back to main account settings view
      setAccountView('main');
    } catch (err) {
      const msg = err?.response?.data?.message || t('errors.failedToLoad');
      // Backend returns specific messages for incorrect current or weak new password
      if (/current password/i.test(msg)) {
        setErrors((prev) => ({ ...prev, current: t('errors.currentPasswordIncorrect'), form: '' }));
      } else if (/complexity|strong|requirements/i.test(msg)) {
        setErrors((prev) => ({ ...prev, next: t('errors.passwordNotStrongEnough'), form: '' }));
      } else {
        setErrors((prev) => ({ ...prev, form: msg }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const passwordStrength = (() => {
    const p = form.next || '';
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s += 1;
    if (/[a-z]/.test(p)) s += 1;
    if (/[A-Z]/.test(p)) s += 1;
    if (/\d/.test(p)) s += 1;
    if (/[^A-Za-z0-9]/.test(p)) s += 1;
    return s; // 0..5
  })();

  
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      side="right"
      width="w-full sm:w-[480px] lg:w-[560px]"
      title={t('settings.title')}
      description={t('settings.description')}
    >
      <div className="p-4 space-y-4 overflow-x-hidden">
        {/* Tab buttons */}
        <div className="flex justify-center">
          <div className="inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground">
            <button
              onClick={() => setTab('account')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                tab === 'account' 
                  ? 'bg-background text-foreground shadow-sm' 
                  : 'hover:bg-background/50'
              }`}
            >
              <User className="h-4 w-4" />
              <span>{t('settings.account')}</span>
            </button>
            <button
              onClick={() => setTab('appearance')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                tab === 'appearance' 
                  ? 'bg-background text-foreground shadow-sm' 
                  : 'hover:bg-background/50'
              }`}
            >
              <Palette className="h-4 w-4" />
              <span>{t('settings.appearance')}</span>
            </button>
          </div>
        </div>

        {/* Tab content */}
        <div className="mt-4">
          {tab === 'account' && (
            <AnimatePresence initial={false} mode="wait">
              {accountView === 'main' ? (
                    <motion.div
                      key="account-main"
                      initial={{ x: '-10%', opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: '10%', opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="space-y-6"
                    >
                      <div className={`flex items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        {user?.profilePic ? (
                        <img
                        src={toAbsoluteUrl(user.profilePic)}
                        alt={user?.username || 'User'}
                        className="w-12 h-12 rounded-full object-cover border border-border"
                        />
                        ) : (
                        <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold border border-border/60 shadow-sm">
                        {(user?.username?.[0] || 'U').toUpperCase()}
                        </div>
                        )}
                        <div className={`min-w-0 flex-1 ${isRTL ? 'text-right' : 'text-left'}`}>
                          <div className="font-medium truncate">{user?.username}</div>
                          <div className="text-xs text-muted-foreground truncate">{user?.email || ''}</div>
                        </div>
                      </div>

                      <div className="h-px bg-border" />

                      <div className="space-y-3">
                        <div>
                          <div className="text-sm font-medium">{t('settings.signOut')}</div>
                          <div className="text-xs text-muted-foreground">{t('settings.signOutDesc')}</div>
                        </div>
                        <button
                          onClick={onLogout}
                          className="w-full px-3 py-2 rounded-md bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {t('settings.logout')}
                        </button>
                      </div>

                      <div className="h-px bg-border" />

                      <div className="space-y-4">
                        <div className="text-sm font-medium">{t('settings.security')}</div>
                        <div className="text-xs text-muted-foreground">{t('settings.resetPasswordDesc')}</div>
                        <button
                          type="button"
                          onClick={() => setAccountView('reset')}
                          className="w-full px-3 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          {t('settings.resetPassword')}
                        </button>
                      </div>

                      <div className="h-px bg-border" />

                      <div className="space-y-4">
                        <div className="text-sm font-medium">{t('settings.privacy')}</div>
                        <div className="text-xs text-muted-foreground">{t('settings.blockedUsersDesc')}</div>
                        <button
                          type="button"
                          onClick={() => setAccountView('blocked')}
                          className="w-full px-3 py-2 rounded-md border border-border bg-background hover:bg-accent flex items-center justify-center gap-2"
                        >
                          <Ban className="h-4 w-4" />
                          {t('settings.blockedUsers')}
                        </button>
                      </div>
                    </motion.div>
                  ) : accountView === 'reset' ? (
                    <motion.div
                      key="account-reset"
                      initial={{ x: '10%', opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: '-10%', opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="space-y-4"
                    >
                      <button
                        type="button"
                        onClick={() => setAccountView('main')}
                        className={`inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground ${isRTL ? 'flex-row-reverse' : ''}`}
                      >
                        <ChevronLeft className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                        {t('settings.back')}
                      </button>

                      <div className="text-sm font-medium">{t('settings.resetPassword')}</div>
                      <PasswordResetForm 
                        form={form}
                        errors={errors}
                        submitting={submitting}
                        handleChange={handleChange}
                        onSubmitReset={onSubmitReset}
                        passwordStrength={passwordStrength}
                        t={t}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="account-blocked"
                      initial={{ x: '10%', opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: '-10%', opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="space-y-4"
                    >
                      <button
                        type="button"
                        onClick={() => setAccountView('main')}
                        className={`inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground ${isRTL ? 'flex-row-reverse' : ''}`}
                      >
                        <ChevronLeft className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                        {t('settings.back')}
                      </button>

                      <div className="text-sm font-medium">{t('settings.blockedUsers')}</div>
                      <div className="text-xs text-muted-foreground">
                        {t('settings.blockedUsersInfo')}
                      </div>

                      {blockedLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
                        </div>
                      ) : blockedUsers.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                          <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-3">
                            <UserX className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <p className="text-sm text-muted-foreground">{t('settings.noBlockedUsers')}</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {blockedUsers.map((blockedUser) => (
                            <div
                              key={blockedUser._id}
                              className={`flex items-center justify-between p-3 rounded-lg border border-border bg-background/50 ${isRTL ? 'flex-row-reverse' : ''}`}
                            >
                              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden relative">
                                  <span className="text-sm font-semibold text-primary">
                                    {(blockedUser.username?.charAt(0) || 'U').toUpperCase()}
                                  </span>
                                  {blockedUser.profilePic && (
                                    <img
                                      src={toAbsoluteUrl(blockedUser.profilePic)}
                                      alt={blockedUser.username}
                                      className="absolute inset-0 w-full h-full object-cover"
                                      onError={(e) => { e.target.style.display = 'none'; }}
                                    />
                                  )}
                                </div>
                                <div className={isRTL ? 'text-right' : ''}>
                                  <p className="text-sm font-medium">{blockedUser.username}</p>
                                  {blockedUser.email && (
                                    <p className="text-xs text-muted-foreground">{blockedUser.email}</p>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => handleUnblock(blockedUser._id)}
                                disabled={unblockingIds.has(blockedUser._id)}
                                className="px-3 py-1.5 text-sm rounded-md border border-border hover:bg-accent disabled:opacity-50 transition-colors"
                              >
                                {unblockingIds.has(blockedUser._id) ? (
                                  <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                                ) : (
                                  t('settings.unblock')
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
            </AnimatePresence>
          )}

          {tab === 'appearance' && (
            <AppearanceTab currentTheme={currentTheme} onThemeChange={onThemeChange} />
          )}
        </div>
      </div>
    </SlideOver>
  );
};

export default SettingsPanel;