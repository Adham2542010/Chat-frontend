import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import api, { createGroup as createGroupApi, toAbsoluteUrl } from '@/services/api';
import { Checkbox } from '@/components/animate-ui/components/radix/checkbox';
import { Search, Users, X, Image as ImageIcon } from 'lucide-react';

const CreateGroupModal = ({ open, onOpenChange }) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState('');
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const res = await api.get('/users');
        setUsers(Array.isArray(res.data) ? res.data : res.data?.users || []);
      } catch {
        setUsers([]);
      }
    })();
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.displayName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const selectedUsers = useMemo(
    () => selected.map((id) => users.find((u) => u._id === id)).filter(Boolean),
    [selected, users]
  );

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const canSubmit = name.trim().length > 0;

  const submit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    try {
      await createGroupApi(name.trim(), selected, photo.trim() || undefined);
      toast(`Created group "${name.trim()}"`, { variant: 'success' });
      onOpenChange(false);
      setName('');
      setPhoto('');
      setSelected([]);
      setSearch('');
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-3xl p-6 border-border/80 bg-card shadow-card">
        <DialogHeader className="space-y-1">
          <DialogTitle className="flex items-center gap-2.5 text-lg font-bold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
              <Users className="h-4 w-4" />
            </span>
            {t('group.createGroup')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Give your shared room a name and pick members to invite.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {error && (
            <div className="rounded-xl border border-destructive/25 bg-destructive/8 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          {/* Group name + optional photo preview */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl avatar-soft border border-border/70 overflow-hidden flex items-center justify-center shrink-0">
              {photo.trim() ? (
                <img
                  src={photo.trim()}
                  alt="Group preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : name.trim() ? (
                <span className="text-lg font-bold">{name.trim()[0].toUpperCase()}</span>
              ) : (
                <ImageIcon className="h-5 w-5 opacity-70" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('group.groupNamePlaceholder')}
                className="h-10 rounded-xl bg-surface-subtle/60 border-border"
              />
            </div>
          </div>

          <Input
            value={photo}
            onChange={(e) => setPhoto(e.target.value)}
            placeholder={`${t('group.photoUrl')} — https://...`}
            className="h-9 rounded-xl text-xs bg-surface-subtle/60 border-border"
          />

          {/* Selected member chips */}
          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedUsers.map((u) => (
                <span
                  key={u._id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft text-primary-soft-foreground px-2.5 py-1 text-xs font-medium"
                >
                  {u.displayName || u.username}
                  <button
                    type="button"
                    onClick={() => toggle(u._id)}
                    className="cursor-pointer rounded-full hover:bg-primary/15 p-0.5"
                    aria-label={`Remove ${u.username}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Member search */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">{t('group.addMembers')}</label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {selected.length} selected
              </span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('group.searchUsers')}
                className="h-9 rounded-xl ps-9 text-xs bg-surface-subtle/60 border-transparent focus-visible:border-primary/40"
              />
            </div>

            <div className="max-h-52 overflow-y-auto rounded-2xl border border-border/80 bg-surface-subtle/30 p-1.5 space-y-0.5">
              {filtered.map((u) => {
                const isSelected = selected.includes(u._id);
                return (
                  <div
                    key={u._id}
                    onClick={() => toggle(u._id)}
                    className={`cursor-pointer flex items-center gap-3 p-2 rounded-xl transition-colors ${
                      isSelected ? 'bg-primary-soft/75' : 'hover:bg-accent/70'
                    }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggle(u._id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`${t('group.select')} ${u.username}`}
                    />
                    <div className="w-8 h-8 rounded-full avatar-soft overflow-hidden flex items-center justify-center text-xs font-bold shrink-0">
                      {u.profilePic ? (
                        <img
                          src={toAbsoluteUrl(u.profilePic)}
                          alt={u.username}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        (u.username?.[0] || 'U').toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {u.displayName || u.username}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">{u.email}</p>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  {t('users.noUsersFound')}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl">
              {t('common.cancel')}
            </Button>
            <Button
              onClick={submit}
              disabled={!canSubmit || loading}
              className="rounded-xl"
              style={{
                background: canSubmit
                  ? 'linear-gradient(135deg, var(--bubble-own) 0%, var(--bubble-own-end) 100%)'
                  : undefined,
              }}
            >
              {loading ? t('group.creating') : t('group.createGroup')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreateGroupModal;
