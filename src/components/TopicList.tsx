import React, { useState } from 'react';
import { Topic } from '../types';
import {
  ListFilter,
  Search,
  CheckCircle,
  XCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Edit2,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  PlusCircle,
  BookOpen
} from 'lucide-react';

interface TopicListProps {
  topics: Topic[];
  activeTopicId: number | null;
  onSelectTopicDirectly: (id: number) => void;
  onToggleTopicActive: (id: number) => void;
  onUpdateTopic: (id: number, updated: { textEn: string; textUr: string }) => void;
  onAddCustomTopic: (textEn: string, textUr: string, category: 'Society' | 'Relationships' | 'Family' | 'Ethics' | 'Education' | 'Technology') => void;
  onRemoveTopic: (id: number) => void;
  onResetToDefaults: () => void;
  inactiveIds: Set<number>;
}

export default function TopicList({
  topics,
  activeTopicId,
  onSelectTopicDirectly,
  onToggleTopicActive,
  onUpdateTopic,
  onAddCustomTopic,
  onRemoveTopic,
  onResetToDefaults,
  inactiveIds
}: TopicListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [isEditingId, setIsEditingId] = useState<number | null>(null);

  // New topic form states
  const [newEn, setNewEn] = useState('');
  const [newUr, setNewUr] = useState('');
  const [newCat, setNewCat] = useState<'Society' | 'Relationships' | 'Family' | 'Ethics' | 'Education' | 'Technology'>('Society');

  // Edit topic form states
  const [editEn, setEditEn] = useState('');
  const [editUr, setEditUr] = useState('');

  // Expandable list state
  const [isExpanded, setIsExpanded] = useState(true);

  // Filter & search topics
  const filteredTopics = topics.filter((t) => {
    const matchesSearch =
      t.textEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.textUr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toString() === searchQuery;
    const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', 'Society', 'Relationships', 'Family', 'Ethics', 'Education', 'Technology'];

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEn.trim() || !newUr.trim()) return;
    onAddCustomTopic(newEn, newUr, newCat);
    setNewEn('');
    setNewUr('');
    setIsAddingTopic(false);
  };

  const handleStartEditing = (topic: Topic) => {
    setIsEditingId(topic.id);
    setEditEn(topic.textEn);
    setEditUr(topic.textUr);
  };

  const handleSaveEdit = (id: number) => {
    if (!editEn.trim() || !editUr.trim()) return;
    onUpdateTopic(id, { textEn: editEn, textUr: editUr });
    setIsEditingId(null);
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Technology':
        return 'bg-teal-950 text-teal-300 border-teal-850';
      case 'Relationships':
        return 'bg-violet-950 text-violet-300 border-violet-850';
      case 'Family':
        return 'bg-amber-950 text-amber-300 border-amber-850';
      case 'Society':
        return 'bg-rose-950 text-rose-300 border-rose-850';
      case 'Ethics':
        return 'bg-emerald-950 text-emerald-300 border-emerald-850';
      case 'Education':
        return 'bg-indigo-950 text-indigo-300 border-indigo-850';
      default:
        return 'bg-slate-850 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="w-full max-w-4xl bg-slate-900/60 border border-slate-800 rounded-3xl p-5 md:p-6 backdrop-blur shadow-xl transition-all duration-300" id="topic-list-panel">
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 font-display text-base font-bold text-slate-200 hover:text-white transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4 text-amber-400" />
          <span>Configure Debate & Speech Topics ({topics.length})</span>
          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={onResetToDefaults}
            className="flex items-center gap-1 px-2.5 py-1 text-slate-400 hover:text-amber-400 font-mono text-xs border border-slate-800 hover:border-amber-900/40 bg-slate-950 rounded transition-all"
            title="Reset topics to default 20 options"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Default 20</span>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4 animate-fadeIn">
          {/* Subtitle / Instructions */}
          <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-2xl">
            You can selectively toggle questions in/out of the spinning pool. Tap on the <span className="text-slate-200 font-semibold">"Checkmark"</span> to disable a topic, edit the text to translate into other languages, or add standard customized debate topics cleanly!
          </p>

          {/* Search Bar & Category Filters */}
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            {/* Search Input Box */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search topics or enter slot ID..."
                value={searchQuery}
                aria-label="Search topics"
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-950 hover:bg-slate-950/80 focus:bg-slate-950 text-slate-200 border border-slate-800 focus:border-amber-500/50 rounded-xl text-xs font-sans outline-none placeholder-slate-600 transition-all"
              />
            </div>

            {/* Tag Filter Pills */}
            <div className="flex flex-wrap gap-1.5 items-center w-full md:w-auto overflow-x-auto no-scrollbar scroll-smooth">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mr-1 hidden lg:inline">Filters:</span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                    selectedCategory === cat
                      ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold shadow-md'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Add custom topic Expandable Form */}
          <div className="border border-slate-800/80 rounded-2xl bg-slate-950 p-3.5">
            {!isAddingTopic ? (
              <button
                onClick={() => setIsAddingTopic(true)}
                className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-bold transition-colors w-full justify-center py-1 border border-dashed border-slate-800 rounded-lg hover:border-amber-500/20"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add Extra/Custom Speaking Topic</span>
              </button>
            ) : (
              <form onSubmit={handleCreateTopic} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    Create Custom Topic Card
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsAddingTopic(false)}
                    className="text-slate-500 hover:text-slate-300 font-mono text-[10px]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-500 mb-1 font-bold">English Question</label>
                    <input
                      type="text"
                      placeholder="e.g. Is remote learning better than offline classes?"
                      value={newEn}
                      onChange={(e) => setNewEn(e.target.value)}
                      className="w-full bg-slate-900 text-slate-200 border border-slate-800 focus:border-amber-500/50 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-mono text-slate-500 mb-1 font-bold">Urdu / Translation</label>
                    <input
                      type="text"
                      placeholder="e.g. Kya online parhai offline classes se behtar hai?"
                      value={newUr}
                      onChange={(e) => setNewUr(e.target.value)}
                      className="w-full bg-slate-900 text-slate-200 border border-slate-800 focus:border-amber-500/50 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 border-t border-slate-900">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <label className="text-[10px] uppercase tracking-wider font-mono text-slate-500 font-bold">Category:</label>
                    <select
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value as any)}
                      className="bg-slate-900 text-slate-300 border border-slate-800 rounded px-2 py-1 text-xs outline-none"
                    >
                      {categories.filter(c => c !== 'All').map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs rounded-lg uppercase tracking-wider flex items-center justify-center gap-1 shadow-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add to Pool
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Topics Grid/List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto max-h-[380px] pr-1" id="topics-render-scroller">
            {filteredTopics.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-600 font-mono text-xs">
                No matching topics found in the deck.
              </div>
            ) : (
              filteredTopics.map((topic) => {
                const isInactive = inactiveIds.has(topic.id);
                const isActiveSpunVal = activeTopicId === topic.id;

                return (
                  <div
                    key={topic.id}
                    className={`
                      border rounded-2xl p-3.5 transition-all duration-300 flex flex-col justify-between relative overflow-hidden backdrop-blur-sm
                      ${isInactive 
                        ? 'border-slate-900 bg-slate-950/40 text-slate-500 opacity-55' 
                        : isActiveSpunVal
                          ? 'border-amber-400 bg-amber-950/20 shadow-lg shadow-amber-950/20'
                          : 'border-slate-800 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-950'
                      }
                    `}
                  >
                    {/* Left vertical category ribbon bar */}
                    <div
                      className="absolute top-0 left-0 bottom-0 w-1 opacity-80"
                      style={{ backgroundColor: isInactive ? '#334155' : topic.color }}
                    />

                    <div>
                      {/* Topic Metadata Block */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-[10px] font-mono font-bold text-slate-300 select-none">
                            {topic.id}
                          </span>
                          <span className={`text-[9px] font-semibold border px-2 py-0.5 rounded-full uppercase tracking-wider ${isInactive ? 'bg-slate-950 text-slate-500 border-slate-900' : getCategoryBadgeClass(topic.category)}`}>
                            {topic.category}
                          </span>
                          {isActiveSpunVal && (
                            <span className="bg-amber-400/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider text-[8px] font-black animate-pulse">
                              Last Selected
                            </span>
                          )}
                        </div>

                        {/* Slide Toggle Controls */}
                        <div className="flex items-center gap-1.5">
                          {/* Toggle Active Switch */}
                          <button
                            onClick={() => onToggleTopicActive(topic.id)}
                            className={`p-1 rounded-full border transition-all ${
                              isInactive
                                ? 'bg-slate-900 text-slate-600 border-slate-800 hover:text-slate-200'
                                : 'bg-amber-400/10 text-amber-400 border-amber-500/20 hover:bg-amber-400/20'
                            }`}
                            title={isInactive ? "Enable this topic on the wheel" : "Disable this topic from being spun"}
                          >
                            {isInactive ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Editing Mode VS Normal Mode */}
                      {isEditingId === topic.id ? (
                        <div className="space-y-2 mt-2">
                          <input
                            type="text"
                            value={editEn}
                            onChange={(e) => setEditEn(e.target.value)}
                            className="w-full bg-slate-900 text-slate-100 border border-slate-800 rounded px-2 py-1 text-xs outline-none"
                          />
                          <input
                            type="text"
                            value={editUr}
                            onChange={(e) => setEditUr(e.target.value)}
                            className="w-full bg-slate-900 text-slate-100 border border-slate-800 rounded px-2 py-1 text-xs outline-none font-medium italic"
                          />
                          <div className="flex justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setIsEditingId(null)}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[9px] font-mono uppercase"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(topic.id)}
                              className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded text-[9px] font-mono uppercase flex items-center gap-0.5"
                            >
                              <Check className="w-3 h-3" /> Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pl-1 text-left select-text">
                          <p className={`text-xs md:text-sm font-semibold leading-relaxed tracking-tight ${isInactive ? 'text-slate-600' : 'text-slate-100'}`}>
                            {topic.textEn}
                          </p>
                          <p className={`text-xs mt-1 italic leading-relaxed ${isInactive ? 'text-slate-600/80' : 'text-slate-400 font-medium'}`}>
                            {topic.textUr}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer Operations */}
                    {isEditingId !== topic.id && (
                      <div className="flex items-center justify-end gap-2 border-t border-slate-900/40 mt-3 pt-2">
                        <button
                          onClick={() => handleStartEditing(topic)}
                          className={`p-1 text-[10px] select-none uppercase font-mono tracking-widest flex items-center gap-1 transition-colors ${isInactive ? 'text-slate-600 hover:text-slate-400' : 'text-slate-500 hover:text-slate-300'}`}
                          title="Edit topic text"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        
                        {/* Only allow deleting if there are more than 5 remaining topics */}
                        {topics.length > 5 && (
                          <button
                            onClick={() => onRemoveTopic(topic.id)}
                            className="p-1 text-[10px] select-none uppercase font-mono tracking-widest flex items-center gap-1 text-slate-600 hover:text-rose-400 transition-colors"
                            title="Remove topic card from wheel"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        )}

                        <button
                          onClick={() => onSelectTopicDirectly(topic.id)}
                          disabled={isInactive}
                          className={`
                            px-2 py-1 rounded-md text-[10px] font-mono uppercase font-bold text-slate-950 transition-all cursor-pointer
                            ${isInactive 
                              ? 'bg-slate-950 text-slate-700 cursor-not-allowed border border-slate-950' 
                              : 'bg-slate-800 hover:bg-amber-400 text-slate-300 hover:text-slate-950'
                            }
                          `}
                        >
                          Select
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
