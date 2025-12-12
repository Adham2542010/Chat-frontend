import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Loader from '@/components/common/Loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
  Users,
  Activity,
  MessageCircle,
  MessageSquare,
  Crown,
  User,
  Mail,
  Calendar,
  Trash2,
  Power,
  Shield,
  ArrowLeft,
  LogOut
} from 'lucide-react';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    // Check if user is admin
    if (user?.role !== 'admin') {
      navigate('/chat');
      return;
    }
    fetchDashboardData();
  }, [user, navigate]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsResponse, usersResponse] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users')
      ]);
      
      setStats(statsResponse.data.stats);
      setUsers(usersResponse.data);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      if (error.response?.status === 403) {
        navigate('/chat');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!confirm(t('admin.confirmDelete', { username }))) {
      return;
    }

    setActionLoading(prev => ({ ...prev, [userId]: true }));
    
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers(prev => prev.filter(user => user._id !== userId));
      // Update stats
      if (stats) {
        setStats(prev => ({
          ...prev,
          totalUsers: prev.totalUsers - 1
        }));
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      alert(t('admin.failedToDelete'));
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    setActionLoading(prev => ({ ...prev, [userId]: true }));
    
    try {
      const response = await api.patch(`/admin/users/${userId}/status`, {
        isActive: !currentStatus
      });
      
      setUsers(prev => prev.map(user => 
        user._id === userId ? { ...user, isActive: !currentStatus } : user
      ));
    } catch (error) {
      console.error('Error toggling user status:', error);
      alert(t('admin.failedToUpdateStatus'));
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleUpdateRole = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    const username = users.find(u => u._id === userId)?.username;
    
    if (!confirm(t('admin.confirmRoleChange', { username, role: newRole }))) {
      return;
    }

    setActionLoading(prev => ({ ...prev, [userId]: true }));
    
    try {
      const response = await api.patch(`/admin/users/${userId}/role`, {
        role: newRole
      });
      
      setUsers(prev => prev.map(user => 
        user._id === userId ? { ...user, role: newRole } : user
      ));
    } catch (error) {
      console.error('Error updating user role:', error);
      alert(t('admin.failedToUpdateRole'));
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: false }));
    }
  };

  if (loading) {
    return <Loader title={t('admin.loadingDashboard')} subtitle={t('admin.fetchingData')} />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{t('admin.title')}</h1>
              <p className="text-sm text-muted-foreground">{t('admin.subtitle')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ThemeToggle />
              <Badge variant={user?.role === 'admin' ? 'default' : 'secondary'} className="flex items-center gap-1">
                <Crown className="h-3 w-3" />
                {user?.role?.toUpperCase()}
              </Badge>
              <span className="text-sm text-muted-foreground hidden sm:inline">{user?.username}</span>
              <div className="flex items-center gap-2">
                <Button 
                  onClick={() => navigate('/chat')} 
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                  <span className="hidden sm:inline">{t('admin.backToChat')}</span>
                  <span className="sm:hidden">{t('admin.back')}</span>
                </Button>
                <Button onClick={logout} variant="outline" size="sm" className="flex items-center gap-2">
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">{t('auth.logout')}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('admin.totalUsers')}</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.onlineUsers} {t('admin.onlineNow')}
                </p>
              </CardContent>
            </Card>

            <Card className="transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('admin.onlineUsers')}</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.onlineUsers}</div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.activeNow')}
                </p>
              </CardContent>
            </Card>

            <Card className="transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('admin.conversations')}</CardTitle>
                <MessageCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalConversations}</div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.totalChats')}
                </p>
              </CardContent>
            </Card>

            <Card className="transition-all duration-300 hover:shadow-md hover:translate-y-[-2px]">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('admin.messages')}</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalMessages}</div>
                <p className="text-xs text-muted-foreground">
                  {t('admin.totalMessagesSent')}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              {t('admin.userManagement')}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t('admin.manageAllUsers')}
            </p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              {/* Desktop Table */}
              <table className="w-full hidden md:table">
                <thead>
                  <tr className="border-b">
                    <th className="text-start p-3 text-sm font-medium">{t('admin.user')}</th>
                    <th className="text-start p-3 text-sm font-medium">{t('admin.email')}</th>
                    <th className="text-start p-3 text-sm font-medium">{t('admin.status')}</th>
                    <th className="text-start p-3 text-sm font-medium">{t('admin.role')}</th>
                    <th className="text-start p-3 text-sm font-medium">{t('admin.joined')}</th>
                    <th className="text-start p-3 text-sm font-medium">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((userItem) => (
                    <tr 
                      key={userItem._id} 
                      className="border-b hover:bg-accent/50 transition-all duration-200 group"
                    >
                      <td className="p-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-medium transition-all duration-200 group-hover:scale-110">
                            {userItem.username?.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium">{userItem.username}</span>
                        </div>
                      </td>
                      <td className="p-3 text-sm">{userItem.email}</td>
                      <td className="p-3">
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full transition-all duration-200 ${
                            userItem.isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                          }`}></div>
                          <Badge variant={
                            userItem.isActive ? 'default' : 'destructive'
                          } className="transition-all duration-200">
                            {userItem.isActive ? t('admin.active') : t('admin.inactive')}
                          </Badge>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge variant={
                          userItem.role === 'admin' ? 'default' : 'secondary'
                        } className="flex items-center gap-1 transition-all duration-200">
                          {userItem.role === 'admin' && <Crown className="h-3 w-3" />}
                          {userItem.role}
                        </Badge>
                      </td>
                      <td className="p-3 text-sm">
                        {new Date(userItem.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3">
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleStatus(userItem._id, userItem.isActive)}
                            disabled={actionLoading[userItem._id] || userItem._id === user?._id}
                            className="flex items-center gap-1 transition-all duration-200"
                          >
                            <Power className="h-3 w-3" />
                            {userItem.isActive ? t('admin.deactivate') : t('admin.activate')}
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateRole(userItem._id, userItem.role)}
                            disabled={actionLoading[userItem._id] || userItem._id === user?._id}
                            className="flex items-center gap-1 transition-all duration-200"
                          >
                            <Shield className="h-3 w-3" />
                            {userItem.role === 'admin' ? t('admin.makeUser') : t('admin.makeAdmin')}
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteUser(userItem._id, userItem.username)}
                            disabled={actionLoading[userItem._id] || userItem._id === user?._id}
                            className="flex items-center gap-1 transition-all duration-200"
                          >
                            <Trash2 className="h-3 w-3" />
                            {t('admin.delete')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-4">
                {users.map((userItem) => (
                  <Card 
                    key={userItem._id} 
                    className="transition-all duration-300 hover:shadow-md hover:border-primary/20 group"
                  >
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        {/* User Info */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-medium transition-all duration-200 group-hover:scale-110">
                              {userItem.username?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-semibold">{userItem.username}</div>
                              <div className="text-sm text-muted-foreground flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {userItem.email}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <Badge variant={
                              userItem.role === 'admin' ? 'default' : 'secondary'
                            } className="flex items-center gap-1">
                              {userItem.role === 'admin' && <Crown className="h-3 w-3" />}
                              {userItem.role}
                            </Badge>
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${
                                userItem.isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                              }`}></div>
                              <Badge variant={
                                userItem.isActive ? 'default' : 'destructive'
                              } className="text-xs">
                                {userItem.isActive ? t('admin.active') : t('admin.inactive')}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        {/* Additional Info */}
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {t('admin.joined')} {new Date(userItem.createdAt).toLocaleDateString()}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleStatus(userItem._id, userItem.isActive)}
                            disabled={actionLoading[userItem._id] || userItem._id === user?._id}
                            className="flex items-center gap-2 flex-1 transition-all duration-200"
                          >
                            <Power className="h-3 w-3" />
                            {userItem.isActive ? t('admin.deactivate') : t('admin.activate')}
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateRole(userItem._id, userItem.role)}
                            disabled={actionLoading[userItem._id] || userItem._id === user?._id}
                            className="flex items-center gap-2 flex-1 transition-all duration-200"
                          >
                            <Shield className="h-3 w-3" />
                            {userItem.role === 'admin' ? t('admin.makeUser') : t('admin.makeAdmin')}
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteUser(userItem._id, userItem.username)}
                            disabled={actionLoading[userItem._id] || userItem._id === user?._id}
                            className="flex items-center gap-2 flex-1 transition-all duration-200"
                          >
                            <Trash2 className="h-3 w-3" />
                            {t('admin.delete')}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {users.length === 0 && (
              <div className="text-center py-8">
                <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">{t('admin.noUsersFound')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;