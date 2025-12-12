import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import api, { createGroup as createGroupApi, toAbsoluteUrl } from '@/services/api';
import { Checkbox } from '@/components/animate-ui/components/radix/checkbox';

const CreateGroupModal = ({ open, onOpenChange }) => {
  const { t } = useTranslation();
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
        setUsers(Array.isArray(res.data) ? res.data : (res.data?.users || []));
      } catch (e) {
        setUsers([]);
      }
    })();
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(u =>
      u.username?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const toggle = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const canSubmit = name.trim().length > 0;

  const submit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    try {
      const conv = await createGroupApi(name.trim(), selected, photo.trim() || undefined);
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('group.createGroup')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {error && (
            <div className="text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('group.groupName')}</label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder={t('group.groupNamePlaceholder')} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('group.photoUrl')}</label>
            <Input value={photo} onChange={e => setPhoto(e.target.value)} placeholder="https://..." />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('group.addMembers')}</label>
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('group.searchUsers')} />
            <div className="max-h-56 overflow-auto border rounded-md">
              {filtered.map(u => (
                <div
                  key={u._id}
                  className="flex items-center gap-3 p-2 hover:bg-accent/50 cursor-pointer"
                >
                  <Checkbox
                    checked={selected.includes(u._id)}
                    onCheckedChange={() => toggle(u._id)}
                    size="lg"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`${t('group.select')} ${u.username}`}
                  />
                  <div className="flex items-center gap-3 flex-1" onClick={() => toggle(u._id)}>
                    {u.profilePic ? (
                      <img src={toAbsoluteUrl(u.profilePic)} alt={u.username}
                        className="w-8 h-8 rounded-full object-cover"
                        loading="lazy"
                        decoding="async" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs">
                        {(u.username?.[0] || 'U').toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-medium">{u.username}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </div>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="p-3 text-sm text-muted-foreground">{t('users.noUsersFound')}</div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
            <Button onClick={submit} disabled={!canSubmit || loading}>
              {loading ? t('group.creating') : t('group.createGroup')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreateGroupModal;
