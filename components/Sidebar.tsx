import React from 'react';
import { ViewMode } from '../types';
import { MessageSquare, Eye, Zap, Sparkles, ChevronRight } from 'lucide-react';

interface SidebarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const menuItems = [
    { mode: ViewMode.Chat, icon: MessageSquare, label: 'Smart Chat', desc: 'Context-aware conversation' },
    { mode: ViewMode.Vision, icon: Eye, label: 'Vision AI', desc: 'Analyze images & scenes' },
    { mode: ViewMode.Live, icon: Zap, label: 'Live Mode', desc: 'Real-time voice & audio' },
  ];

  return (
    <div className="flex flex-col h-full p-4 lg:p-6">
      <div className="flex items-center gap-3 px-2 mb-10 mt-2">
        <div className="relative group">
          <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
          <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-lg border border-white/10">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-tight text-white">Gemini Cortex</h1>
          <p className="text-[10px] font-medium text-indigo-400 uppercase tracking-wider">Multimodal v2.0</p>
        </div>
      </div>

      <nav className="space-y-3 flex-1">
        {menuItems.map((item) => {
          const isActive = currentView === item.mode;
          return (
            <button
              key={item.mode}
              onClick={() => onViewChange(item.mode)}
              className={`
                group w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 relative overflow-hidden
                ${isActive 
                  ? 'bg-white/5 border border-white/10 shadow-xl' 
                  : 'hover:bg-white/5 border border-transparent'}
              `}
            >
              {isActive && (
                <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-indigo-400 to-purple-400 rounded-full" />
              )}
              
              <div className={`
                p-2 rounded-lg transition-colors
                ${isActive ? 'bg-indigo-500/20 text-indigo-300' : 'bg-white/5 text-slate-400 group-hover:text-slate-200'}
              `}>
                <item.icon className="w-5 h-5" />
              </div>
              
              <div className="flex-1 text-left">
                <span className={`block text-sm font-semibold ${isActive ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                  {item.label}
                </span>
                <span className="block text-xs text-slate-500 group-hover:text-slate-400 transition-colors">
                  {item.desc}
                </span>
              </div>

              {isActive && <ChevronRight className="w-4 h-4 text-indigo-400" />}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto">
        <div className="px-5 py-4 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/10 rounded-full blur-xl -mr-10 -mt-10 group-hover:bg-indigo-500/20 transition-colors"></div>
          <p className="text-xs font-medium text-slate-300 relative z-10">
            Powered by <span className="text-indigo-400">Gemini 2.5</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1 relative z-10">
            Advanced reasoning & multimodal capabilities active.
          </p>
        </div>
      </div>
    </div>
  );
};