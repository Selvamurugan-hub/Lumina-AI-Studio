/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  MessageSquare, 
  History, 
  Settings, 
  Send, 
  Loader2, 
  ChevronRight,
  Plus,
  Trash2,
  Download,
  Maximize2,
  X,
  Copy,
  Eraser
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Markdown from 'react-markdown';
import { generateText, generateImage } from './services/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type View = 'home' | 'chat' | 'imagine' | 'gallery';
type AspectRatio = '1:1' | '16:9' | '9:16';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  view, 
  activeView, 
  setActiveView 
}: { 
  icon: any, 
  label: string, 
  view: View, 
  activeView: View, 
  setActiveView: (view: View) => void 
}) => (
  <button
    onClick={() => setActiveView(view)}
    className={cn(
      "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200",
      activeView === view 
        ? "bg-white/10 text-white shadow-[0_0_20px_rgba(255,255,255,0.05)]" 
        : "text-white/40 hover:text-white/70 hover:bg-white/5"
    )}
  >
    <Icon size={20} />
    <span className="text-sm font-medium">{label}</span>
    {activeView === view && (
      <motion.div 
        layoutId="active-pill"
        className="ml-auto w-1 h-4 bg-white rounded-full"
      />
    )}
  </button>
);

export default function App() {
  const [activeView, setActiveView] = useState<View>('home');
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [imaginePrompt, setImaginePrompt] = useState('');
  const [imagineRatio, setImagineRatio] = useState<AspectRatio>('1:1');
  const [isImagineLoading, setIsImagineLoading] = useState(false);
  const [gallery, setGallery] = useState<GeneratedImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    fetchGallery();
  }, []);

  const fetchGallery = async () => {
    try {
      const response = await fetch('/api/gallery');
      const data = await response.json();
      setGallery(data);
    } catch (error) {
      console.error('Failed to fetch gallery:', error);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await generateText(chatInput);
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response || 'I apologize, I could not generate a response.',
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleImagineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imaginePrompt.trim() || isImagineLoading) return;

    setIsImagineLoading(true);
    try {
      const imageUrl = await generateImage(imaginePrompt, imagineRatio);
      const newImage: GeneratedImage = {
        id: Date.now().toString(),
        url: imageUrl,
        prompt: imaginePrompt,
        timestamp: Date.now(),
      };
      
      // Save to database
      await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newImage),
      });

      setGallery(prev => [newImage, ...prev]);
      setImaginePrompt('');
    } catch (error) {
      console.error('Imagine error:', error);
    } finally {
      setIsImagineLoading(false);
    }
  };

  const deleteImage = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/gallery/${id}`, { method: 'DELETE' });
      setGallery(prev => prev.filter(img => img.id !== id));
      if (selectedImage?.id === id) setSelectedImage(null);
    } catch (error) {
      console.error('Failed to delete image:', error);
    }
  };

  const clearChat = () => {
    if (confirm('Clear conversation history?')) {
      setMessages([]);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Simple feedback could be added here
  };

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 flex flex-col p-6 gap-8">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
            <Sparkles className="text-black" size={18} />
          </div>
          <h1 className="font-display text-xl font-semibold tracking-tight">Lumina</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <SidebarItem icon={Sparkles} label="Overview" view="home" activeView={activeView} setActiveView={setActiveView} />
          <SidebarItem icon={MessageSquare} label="Intelligent Chat" view="chat" activeView={activeView} setActiveView={setActiveView} />
          <SidebarItem icon={ImageIcon} label="Imagine" view="imagine" activeView={activeView} setActiveView={setActiveView} />
          <SidebarItem icon={History} label="Gallery" view="gallery" activeView={activeView} setActiveView={setActiveView} />
        </nav>

        <div className="mt-auto pt-6 border-t border-white/5">
          <button className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-white/40 hover:text-white/70 transition-colors">
            <Settings size={20} />
            <span className="text-sm font-medium">Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          {activeView === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 p-12 flex flex-col items-center justify-center text-center max-w-4xl mx-auto"
            >
              <h2 className="font-display text-7xl font-medium mb-6 gradient-text leading-tight">
                Crafting the future of <br /> creative intelligence.
              </h2>
              <p className="text-white/50 text-xl max-w-2xl mb-12 leading-relaxed">
                Lumina is your premium workspace for high-fidelity image generation, 
                advanced reasoning, and creative exploration powered by Gemini.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setActiveView('chat')}
                  className="px-8 py-4 bg-white text-black rounded-full font-medium hover:bg-white/90 transition-all flex items-center gap-2"
                >
                  Start Creating <ChevronRight size={18} />
                </button>
                <button 
                  onClick={() => setActiveView('imagine')}
                  className="px-8 py-4 glass rounded-full font-medium hover:bg-white/10 transition-all"
                >
                  Explore Models
                </button>
              </div>

              {/* Stats/Features Grid */}
              <div className="grid grid-cols-3 gap-6 mt-24 w-full">
                {[
                  { label: "Models", value: "Gemini 3.1 Pro" },
                  { label: "Resolution", value: "Up to 4K" },
                  { label: "Latency", value: "< 2.4s" }
                ].map((stat, i) => (
                  <div key={i} className="glass p-6 rounded-3xl text-left">
                    <p className="text-white/40 text-xs uppercase tracking-widest mb-2">{stat.label}</p>
                    <p className="text-2xl font-display italic">{stat.value}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeView === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col h-full max-w-5xl mx-auto w-full p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-2xl">Intelligent Chat</h3>
                {messages.length > 0 && (
                  <button 
                    onClick={clearChat}
                    className="p-2 text-white/20 hover:text-red-400 transition-colors"
                    title="Clear Chat"
                  >
                    <Eraser size={20} />
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto pr-4 space-y-6 scrollbar-hide">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-white/20">
                    <MessageSquare size={48} className="mb-4 opacity-20" />
                    <p className="text-lg">Start a conversation with Lumina</p>
                  </div>
                )}
                {messages.map((msg) => (
                  <div 
                    key={msg.id}
                    className={cn(
                      "flex flex-col max-w-[85%] gap-2",
                      msg.role === 'user' ? "ml-auto items-end" : "items-start"
                    )}
                  >
                    <div className={cn(
                      "px-6 py-4 rounded-3xl text-sm leading-relaxed markdown-body",
                      msg.role === 'user' 
                        ? "bg-white text-black" 
                        : "glass text-white/90"
                    )}>
                      <Markdown>{msg.content}</Markdown>
                    </div>
                    <span className="text-[10px] text-white/20 uppercase tracking-tighter">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex items-center gap-3 text-white/40 text-sm italic ml-2">
                    <Loader2 size={16} className="animate-spin" />
                    Lumina is thinking...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleChatSubmit} className="mt-8 relative">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask anything..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 pr-16 focus:outline-none focus:border-white/20 transition-all"
                />
                <button 
                  type="submit"
                  disabled={!chatInput.trim() || isChatLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white text-black rounded-xl flex items-center justify-center hover:bg-white/90 disabled:opacity-50 transition-all"
                >
                  <Send size={18} />
                </button>
              </form>
            </motion.div>
          )}

          {activeView === 'imagine' && (
            <motion.div
              key="imagine"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col h-full max-w-5xl mx-auto w-full p-8"
            >
              <div className="flex-1 flex flex-col items-center justify-center">
                {isImagineLoading ? (
                  <div className="flex flex-col items-center gap-6">
                    <div className="w-64 h-64 glass rounded-3xl flex items-center justify-center overflow-hidden relative">
                      <motion.div 
                        animate={{ 
                          scale: [1, 1.1, 1],
                          opacity: [0.3, 0.6, 0.3]
                        }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute inset-0 bg-white/10 blur-3xl"
                      />
                      <Loader2 size={32} className="animate-spin text-white/40" />
                    </div>
                    <p className="text-white/40 text-sm tracking-widest uppercase">Synthesizing Pixels...</p>
                  </div>
                ) : gallery.length > 0 && activeView === 'imagine' ? (
                  <div className="w-full max-w-2xl aspect-square glass rounded-3xl overflow-hidden group relative">
                    <img 
                      src={gallery[0].url} 
                      alt="Generated" 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                       <button 
                        onClick={() => setSelectedImage(gallery[0])}
                        className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                       >
                        <Maximize2 size={20} />
                       </button>
                       <a 
                        href={gallery[0].url} 
                        download="lumina-gen.png"
                        className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                       >
                        <Download size={20} />
                       </a>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-white/20">
                    <ImageIcon size={64} className="mb-4 opacity-10" />
                    <p className="text-lg">Describe your vision</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleImagineSubmit} className="mt-8 space-y-4">
                <div className="relative">
                  <textarea
                    value={imaginePrompt}
                    onChange={(e) => setImaginePrompt(e.target.value)}
                    placeholder="A futuristic city floating in a nebula, cinematic lighting, 8k..."
                    rows={3}
                    className="w-full bg-white/5 border border-white/10 rounded-3xl px-6 py-5 pr-16 focus:outline-none focus:border-white/20 transition-all resize-none"
                  />
                  <button 
                    type="submit"
                    disabled={!imaginePrompt.trim() || isImagineLoading}
                    className="absolute right-4 bottom-4 w-12 h-12 bg-white text-black rounded-2xl flex items-center justify-center hover:bg-white/90 disabled:opacity-50 transition-all"
                  >
                    <Plus size={24} />
                  </button>
                </div>
                <div className="flex gap-2">
                  {(['1:1', '16:9', '9:16'] as AspectRatio[]).map((ratio) => (
                    <button 
                      key={ratio}
                      type="button"
                      onClick={() => setImagineRatio(ratio)}
                      className={cn(
                        "px-4 py-2 rounded-full text-xs font-medium transition-all",
                        imagineRatio === ratio 
                          ? "bg-white text-black" 
                          : "glass text-white/40 hover:text-white/80"
                      )}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </form>
            </motion.div>
          )}

          {activeView === 'gallery' && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 p-8 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-display text-3xl">Your Creations</h3>
                <span className="text-white/40 text-sm">{gallery.length} items</span>
              </div>
              
              {gallery.length === 0 ? (
                <div className="h-[60vh] flex flex-col items-center justify-center text-white/20">
                  <History size={48} className="mb-4 opacity-10" />
                  <p>No creations yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {gallery.map((img) => (
                    <motion.div 
                      layoutId={img.id}
                      key={img.id}
                      className="aspect-square glass rounded-2xl overflow-hidden group relative cursor-pointer"
                      onClick={() => setSelectedImage(img)}
                    >
                      <img src={img.url} alt={img.prompt} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
                        <div className="flex justify-end">
                          <button 
                            onClick={(e) => deleteImage(img.id, e)}
                            className="p-2 bg-white/10 hover:bg-red-500/20 text-white/40 hover:text-red-400 rounded-lg transition-all"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <p className="text-[10px] text-white/80 line-clamp-2">{img.prompt}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Image Modal */}
        <AnimatePresence>
          {selectedImage && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-8"
              onClick={() => setSelectedImage(null)}
            >
              <motion.div 
                layoutId={selectedImage.id}
                className="max-w-5xl w-full aspect-square glass rounded-3xl overflow-hidden relative"
                onClick={(e) => e.stopPropagation()}
              >
                <img src={selectedImage.url} alt="Full View" className="w-full h-full object-contain" />
                <div className="absolute top-6 right-6 flex gap-2">
                  <a 
                    href={selectedImage.url} 
                    download="lumina-gen.png"
                    className="p-3 glass rounded-full hover:bg-white/10 transition-colors"
                  >
                    <Download size={20} />
                  </a>
                  <button 
                    onClick={() => setSelectedImage(null)}
                    className="p-3 glass rounded-full hover:bg-white/10 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="absolute bottom-0 inset-x-0 p-8 bg-gradient-to-t from-black/80 to-transparent flex items-end justify-between">
                  <div>
                    <p className="text-white/60 text-sm mb-2 uppercase tracking-widest">Prompt</p>
                    <p className="text-lg font-medium">{selectedImage.prompt}</p>
                  </div>
                  <button 
                    onClick={() => copyToClipboard(selectedImage.prompt)}
                    className="p-3 glass rounded-full hover:bg-white/10 transition-colors"
                    title="Copy Prompt"
                  >
                    <Copy size={20} />
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
