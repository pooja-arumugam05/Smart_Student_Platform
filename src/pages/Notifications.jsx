import { useState } from 'react';
import { Bell, BookOpen, Calendar, AlertTriangle, CheckCheck, Inbox } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import { useNotifications } from '../hooks/useNotifications';
import { formatRelativeTime } from '../utils/helpers';

const TABS = ['All', 'academic', 'schedule', 'alert', 'admin'];

const TYPE_CONFIG = {
  academic: { icon: BookOpen, color: 'text-dark-teal dark:text-muted-blue', bg: 'bg-muted-blue/20 dark:bg-muted-blue/30' },
  schedule: { icon: Calendar, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/30' },
  alert: { icon: AlertTriangle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/30' },
  admin: { icon: Bell, color: 'text-dark-teal dark:text-muted-blue', bg: 'bg-muted-blue/20 dark:bg-muted-blue/30' },
};

export default function Notifications() {
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead } = useNotifications();
  const [activeTab, setActiveTab] = useState('All');

  const filtered = activeTab === 'All' ? notifications : notifications.filter(n => n.type === activeTab);

  return (
    <div className="min-h-screen bg-white dark:bg-very-dark-blue">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-dark-gray dark:text-white flex items-center gap-2">
              Notifications
              {unreadCount > 0 && (
                <span className="px-2.5 py-0.5 bg-red-500 text-white text-sm font-bold rounded-full">{unreadCount}</span>
              )}
            </h1>
            <p className="text-muted-blue dark:text-muted-blue/70 text-sm mt-1">Stay updated with your academic activities</p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-2 px-4 py-2 bg-muted-blue/20 dark:bg-muted-blue/30 text-dark-teal dark:text-muted-blue rounded-xl text-sm font-semibold hover:bg-muted-blue/30 dark:hover:bg-muted-blue/40 transition-colors"
            >
              <CheckCheck className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-dark-teal text-white shadow-sm'
                  : 'bg-white dark:bg-dark-gray text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-gray/50 border border-gray-200 dark:border-muted-blue'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-dark-gray rounded-xl p-4 animate-pulse flex gap-4">
                <div className="w-10 h-10 bg-gray-200 dark:bg-muted-blue/30 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-muted-blue/30 rounded w-1/3" />
                  <div className="h-3 bg-gray-200 dark:bg-muted-blue/30 rounded w-2/3" />
                </div>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-dark-gray rounded-2xl flex items-center justify-center mb-4">
                <Inbox className="w-8 h-8 text-muted-blue" />
              </div>
              <h3 className="text-dark-gray dark:text-gray-300 font-semibold mb-1">You're all caught up!</h3>
              <p className="text-muted-blue dark:text-muted-blue/60 text-sm">No notifications in this category</p>
            </div>
          ) : (
            filtered.map(n => {
              const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.admin;
              const Icon = config.icon;
              return (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && markAsRead(n.id)}
                  className={`flex items-start gap-4 p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                    n.is_read
                      ? 'bg-white dark:bg-dark-gray border-gray-200 dark:border-muted-blue'
                      : 'bg-muted-blue/20 dark:bg-muted-blue/30 border-muted-blue dark:border-muted-blue hover:bg-muted-blue/30 dark:hover:bg-muted-blue/40'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${config.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${n.is_read ? 'text-gray-700 dark:text-gray-300' : 'text-dark-gray dark:text-white'}`}>
                      {n.title}
                    </p>
                    <p className="text-sm text-muted-blue dark:text-muted-blue/70 mt-0.5 leading-relaxed">{n.body}</p>
                    <p className="text-xs text-muted-blue dark:text-muted-blue/60 mt-1">{formatRelativeTime(n.created_at)}</p>
                  </div>
                  {!n.is_read && (
                    <div className="w-2.5 h-2.5 bg-dark-teal rounded-full flex-shrink-0 mt-1.5" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
