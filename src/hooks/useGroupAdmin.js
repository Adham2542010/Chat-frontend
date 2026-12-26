import { useState } from 'react';
import {
  removeGroupMember as removeGroupMemberApi,
  addGroupAdmin as addGroupAdminApi,
  removeGroupAdmin as removeGroupAdminApi,
} from '@/services/api';

/**
 * Group membership/admin actions and role checks.
 */
export const useGroupAdmin = ({
  conversation,
  user,
  groupDetails,
  setGroupDetails,
  setGroupMembers,
  setSelectedGroup,
}) => {
  const [makingAdminIds, setMakingAdminIds] = useState(new Set());
  const [removingMemberIds, setRemovingMemberIds] = useState(new Set());
  const [removingAdminIds, setRemovingAdminIds] = useState(new Set());

  const syncGroupFromServer = (updated) => {
    setGroupDetails(updated);
    setGroupMembers(updated?.participants || []);
    setSelectedGroup(prev => prev ? { ...prev, participants: updated?.participants || [] } : prev);
  };

  const handleKickMember = async (memberId) => {
    if (!memberId || !conversation?._id) return;
    try {
      setRemovingMemberIds(prev => {
        const s = new Set(prev);
        s.add(memberId);
        return s;
      });
      const updated = await removeGroupMemberApi(conversation._id, memberId);
      syncGroupFromServer(updated);
    } catch (e) {
      console.error('Failed to remove member', e);
      const errorMsg = e?.response?.data?.message || e?.message || 'Failed to remove member';
      alert(errorMsg);
    } finally {
      setRemovingMemberIds(prev => {
        const s = new Set(prev);
        s.delete(memberId);
        return s;
      });
    }
  };

  const handleMakeAdmin = async (memberId) => {
    if (!memberId || !conversation?._id) return;
    try {
      setMakingAdminIds(prev => {
        const s = new Set(prev);
        s.add(memberId);
        return s;
      });
      const updated = await addGroupAdminApi(conversation._id, memberId);
      syncGroupFromServer(updated);
    } catch (e) {
      console.error('Failed to add admin', e);
      const errorMsg = e?.response?.data?.message || e?.message || 'Failed to make admin';
      alert(errorMsg);
    } finally {
      setMakingAdminIds(prev => {
        const s = new Set(prev);
        s.delete(memberId);
        return s;
      });
    }
  };

  const handleRemoveAdmin = async (memberId) => {
    if (!memberId || !conversation?._id) return;
    try {
      setRemovingAdminIds(prev => {
        const s = new Set(prev);
        s.add(memberId);
        return s;
      });
      const updated = await removeGroupAdminApi(conversation._id, memberId);
      syncGroupFromServer(updated);
    } catch (e) {
      console.error('Failed to remove admin', e);
      const errorMsg = e?.response?.data?.message || e?.message || 'Failed to remove admin';
      alert(errorMsg);
    } finally {
      setRemovingAdminIds(prev => {
        const s = new Set(prev);
        s.delete(memberId);
        return s;
      });
    }
  };

  // Check if current user is an admin
  const isCurrentUserAdmin = () => {
    if (!conversation?.isGroup || !user?._id || !groupDetails) return false;
    const userId = user._id.toString();
    const groupAdminId = groupDetails.groupAdmin?._id?.toString() || groupDetails.groupAdmin?.toString();
    const isOwner = groupAdminId === userId;
    const isCoAdmin = Array.isArray(groupDetails.groupAdmins) &&
      groupDetails.groupAdmins.some(a => {
        const adminId = a?._id?.toString() || a?.toString();
        return adminId === userId;
      });
    return isOwner || isCoAdmin;
  };

  const isCurrentUserOwner = () => {
    if (!groupDetails || !user?._id) return false;
    const userId = user._id.toString();
    const groupAdminId = groupDetails.groupAdmin?._id?.toString() || groupDetails.groupAdmin?.toString();
    return groupAdminId === userId;
  };

  // Check if a member is an admin
  const isMemberAdmin = (memberId) => {
    if (!groupDetails || !memberId) return false;
    const mid = memberId.toString();
    const groupAdminId = groupDetails.groupAdmin?._id?.toString() || groupDetails.groupAdmin?.toString();
    const isOwner = groupAdminId === mid;
    const isCoAdmin = Array.isArray(groupDetails.groupAdmins) &&
      groupDetails.groupAdmins.some(a => {
        const adminId = a?._id?.toString() || a?.toString();
        return adminId === mid;
      });
    return isOwner || isCoAdmin;
  };

  return {
    makingAdminIds,
    removingMemberIds,
    removingAdminIds,
    handleKickMember,
    handleMakeAdmin,
    handleRemoveAdmin,
    isCurrentUserAdmin,
    isCurrentUserOwner,
    isMemberAdmin,
  };
};
