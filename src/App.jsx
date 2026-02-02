import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, Sun, Moon, Type, FileText, ChevronLeft, FastForward, Rewind, Upload, Loader2, X } from 'lucide-react';

import * as pdfjsLib from 'pdfjs-dist';
import * as mammoth from 'mammoth';

// Set up PDF.js worker - this tells Vite to bundle the worker as a separate file and provides the URL to PDF.js
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

// Wrapper functions to maintain compatibility with existing code flow
const loadPdfJs = async () => pdfjsLib;
const loadMammoth = async () => mammoth;

const getPivotIndex = (word) => {
  const len = word.length;
  if (len === 1) return 0;
  if (len >= 2 && len <= 5) return 1;
  if (len >= 6 && len <= 9) return 2;
  if (len >= 10 && len <= 13) return 3;
  return 4;
};

const processWord = (word) => {
  if (!word) return { left: '', pivot: '', right: '' };
  const cleanWord = word;
  const pivotIndex = getPivotIndex(cleanWord);

  return {
    left: cleanWord.substring(0, pivotIndex),
    pivot: cleanWord[pivotIndex],
    right: cleanWord.substring(pivotIndex + 1)
  };
};

// --- Components ---

const Button = ({ onClick, children, className = '', variant = 'primary', disabled = false }) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 disabled:active:scale-100";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/20",
    secondary: "bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600",
    outline: "border-2 border-gray-200 text-gray-600 hover:border-gray-400 dark:border-gray-700 dark:text-gray-400 dark:hover:border-gray-500",
    ghost: "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

export default function App() {
  const [text, setText] = useState("");
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(350);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showInput, setShowInput] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState("");

  const timerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Parse text into words when input changes
  useEffect(() => {
    const processed = text
      .trim()
      .split(/\s+/)
      .filter(w => w.length > 0);
    setWords(processed);
    setCurrentIndex(0);
  }, [text]);

  // Main Reading Loop
  useEffect(() => {
    if (isPlaying && words.length > 0 && currentIndex < words.length) {
      const currentWord = words[currentIndex];
      let delay = 60000 / wpm;

      if (currentWord.includes('.') || currentWord.includes('!') || currentWord.includes('?')) {
        delay *= 2.0;
      } else if (currentWord.includes(',') || currentWord.includes(';') || currentWord.includes(':')) {
        delay *= 1.5;
      } else if (currentWord.length > 10) {
        delay *= 1.3;
      }

      timerRef.current = setTimeout(() => {
        setCurrentIndex(prev => {
          if (prev + 1 >= words.length) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, delay);
    } else {
      clearTimeout(timerRef.current);
    }

    return () => clearTimeout(timerRef.current);
  }, [isPlaying, currentIndex, wpm, words]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (showInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      } else if (e.code === 'ArrowLeft') {
        setCurrentIndex(prev => Math.max(0, prev - 10));
      } else if (e.code === 'ArrowRight') {
        setCurrentIndex(prev => Math.min(words.length - 1, prev + 10));
      } else if (e.code === 'ArrowUp') {
        setWpm(prev => Math.min(1500, prev + 50));
      } else if (e.code === 'ArrowDown') {
        setWpm(prev => Math.max(50, prev - 50));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showInput, words.length]);

  const handleStart = () => {
    if (words.length === 0) return;
    setShowInput(false);
    setIsPlaying(true);
  };

  const handleBack = () => {
    setIsPlaying(false);
    setShowInput(true);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setFileName(file.name);
    setIsPlaying(false);

    try {
      const fileType = file.name.split('.').pop().toLowerCase();

      if (fileType === 'pdf') {
        // PDF Logic
        const pdfjs = await loadPdfJs();
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => item.str).join(' ');
          fullText += pageText + ' ';
        }
        setText(fullText);
      }
      else if (fileType === 'docx') {
        // DOCX Logic
        const mammoth = await loadMammoth();
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setText(result.value);
      }
      else if (fileType === 'html' || fileType === 'htm') {
        // HTML Logic - Parse and strip tags
        const textContent = await file.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(textContent, 'text/html');
        // Clean up scripts and styles before extracting text
        doc.querySelectorAll('script, style, noscript, iframe, svg').forEach(el => el.remove());
        const cleanText = doc.body.textContent || doc.body.innerText || "";
        setText(cleanText.trim());
      }
      else {
        // Default Logic: Try to read as plain text (txt, md, json, xml, log, etc.)
        const textContent = await file.text();
        setText(textContent);
      }

    } catch (error) {
      console.error("File load error:", error);
      alert(`Failed to load ${fileName}. Please ensure it is a valid text-based file.`);
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const currentProcessedWord = useMemo(() => {
    if (!words[currentIndex]) return { left: 'Speed', pivot: 'R', right: 'ead' };
    return processWord(words[currentIndex]);
  }, [words, currentIndex]);

  const timeRemaining = useMemo(() => {
    if (words.length === 0) return 0;
    const wordsLeft = words.length - currentIndex;
    return Math.ceil(wordsLeft / wpm);
  }, [words, currentIndex, wpm]);

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-700 ${isDarkMode
      ? 'bg-slate-950 text-slate-100 selection:bg-blue-500/30'
      : 'bg-slate-50 text-slate-900 selection:bg-blue-200'}`}>

      {/* Dynamic Background Gradient */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20 dark:opacity-40">
        <div className={`absolute -top-1/4 -right-1/4 w-[600px] h-[600px] rounded-full blur-[120px] mix-blend-screen animate-pulse ${isDarkMode ? 'bg-blue-900' : 'bg-blue-200'}`} />
        <div className={`absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] rounded-full blur-[120px] mix-blend-screen animate-pulse delay-700 ${isDarkMode ? 'bg-indigo-900' : 'bg-indigo-100'}`} />
      </div>

      {/* Header */}
      <header className={`relative z-10 px-6 py-4 flex items-center justify-between border-b backdrop-blur-md ${isDarkMode ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-white/50'}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">
            <FastForward size={22} fill="currentColor" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-indigo-500">SpeedReader</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] font-semibold opacity-40">Next Gen Reading</p>
          </div>
        </div>
        <button
          onClick={() => setIsDarkMode(!isDarkMode)}
          className={`p-2.5 rounded-xl transition-all duration-300 ${isDarkMode
            ? 'bg-slate-800 hover:bg-slate-700 text-yellow-400'
            : 'bg-white hover:bg-slate-100 text-slate-600 shadow-sm border border-slate-200'}`}
        >
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-5xl mx-auto p-6">

        {showInput ? (
          /* Input View */
          <div className="w-full max-w-3xl animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="mb-10 text-center space-y-3">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Focus on the <span className="text-blue-500">flow</span>.</h2>
              <p className={`text-base max-w-lg mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Absorb information 3x faster with serial visual presentation. No eye movements, just pure comprehension.
              </p>
            </div>

            <div className={`relative w-full rounded-2xl overflow-hidden shadow-2xl transition-all duration-500 border
              ${isDarkMode ? 'border-slate-800 bg-slate-900/80 glass' : 'border-slate-200 bg-white shadow-slate-200/50'}`}>

              {/* Text Area or Loading State */}
              <div className="min-h-[320px]">
                {isLoading ? (
                  <div className="w-full h-[320px] flex flex-col items-center justify-center gap-4">
                    <div className="relative">
                      <Loader2 className="animate-spin text-blue-500" size={48} />
                      <div className="absolute inset-0 blur-xl bg-blue-500/20 scale-150 animate-pulse" />
                    </div>
                    <p className="text-sm font-medium animate-pulse opacity-60">Architecting your experience...</p>
                  </div>
                ) : (
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Drop your thoughts here or import a document..."
                    className={`w-full h-[320px] p-8 resize-none focus:outline-none bg-transparent text-lg leading-relaxed ${isDarkMode ? 'text-slate-100 placeholder:text-slate-600' : 'text-slate-800 placeholder:text-slate-400'}`}
                  />
                )}
              </div>

              {/* Toolbar */}
              <div className={`p-5 flex flex-wrap gap-4 justify-between items-center border-t backdrop-blur-xl ${isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/80'}`}>
                <div className="flex items-center gap-4">
                  <div className={`px-3 py-1 rounded-full text-xs font-mono border ${isDarkMode ? 'bg-slate-800 border-slate-700 opacity-60' : 'bg-slate-200/50 border-slate-300/50 opacity-70'}`}>
                    {words.length.toLocaleString()} words
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".txt,.pdf,.docx,.md,.markdown,.html,.htm,.json,.xml,.log,.csv,.yaml,.yml"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`group flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl transition-all ${isDarkMode
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      : 'bg-white hover:bg-slate-100 text-slate-600 shadow-sm border border-slate-200'
                      }`}
                  >
                    <Upload size={14} className="group-hover:-translate-y-0.5 transition-transform" />
                    Import
                  </button>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="ghost"
                    onClick={() => { setText(''); setFileName(''); }}
                    disabled={!text || isLoading}
                    className="hover:bg-red-500/10 hover:text-red-400"
                  >
                    Clear
                  </Button>
                  <Button
                    onClick={handleStart}
                    disabled={words.length === 0 || isLoading}
                    className="px-8 shadow-blue-500/30 font-bold"
                  >
                    <Play size={16} fill="white" /> Start Reading
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className={`p-6 rounded-2xl border transition-all hover:scale-[1.02] ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 mb-4">
                  <Type size={20} />
                </div>
                <h3 className="font-bold text-lg mb-2">Optimal Point</h3>
                <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  We align words to their "Optimal Recognition Point", eliminating the need for your eyes to move across the page.
                </p>
              </div>
              <div className={`p-6 rounded-2xl border transition-all hover:scale-[1.02] ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500 mb-4">
                  <FileText size={20} />
                </div>
                <h3 className="font-bold text-lg mb-2">Private & Local</h3>
                <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  All processing happens directly in your browser. Your files and texts never leave your device.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Reader View */
          <div className="w-full flex flex-col items-center animate-in zoom-in-95 duration-500">

            {/* Top Stats */}
            <div className="w-full max-w-2xl flex justify-between items-center mb-8 px-2">
              <button
                onClick={handleBack}
                className={`flex items-center gap-1.5 transition-all text-sm font-bold opacity-60 hover:opacity-100 hover:text-blue-500`}
              >
                <ChevronLeft size={18} /> BACK TO EDITOR
              </button>
              <div className={`font-mono text-xs px-3 py-1 rounded-full border ${isDarkMode ? 'border-slate-800' : 'border-slate-200'} opacity-60`}>
                ETA: {timeRemaining}m
              </div>
            </div>

            {/* THE READER BOX */}
            <div className={`relative w-full max-w-3xl h-64 md:h-80 rounded-[32px] shadow-2xl flex items-center justify-center mb-10 overflow-hidden select-none border-y-2
              ${isDarkMode ? 'bg-slate-950 border-slate-800/50 reader-shadow' : 'bg-white border-slate-100 shadow-blue-500/5'}`}>

              {/* Guides */}
              <div className={`absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 opacity-[0.03] ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <div className={`absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 opacity-[0.03] ${isDarkMode ? 'bg-white' : 'bg-black'}`} />

              {/* Red Focus Markers */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-1.5 bg-red-500/40 rounded-b-full shadow-[0_0_10px_rgba(239,68,68,0.4)]" />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-1.5 bg-red-500/40 rounded-t-full shadow-[0_0_10px_rgba(239,68,68,0.4)]" />

              {/* The Word */}
              <div className="relative flex items-baseline text-6xl md:text-8xl font-mono tracking-tight z-10">
                <span className={`flex-1 text-right text-slate-400 dark:text-slate-500 font-light`}>
                  {currentProcessedWord.left}
                </span>
                <span className="font-bold text-red-500 mx-0.5 relative">
                  {currentProcessedWord.pivot}
                  <span className="absolute inset-0 blur-lg bg-red-500/20" />
                </span>
                <span className={`flex-1 text-left ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {currentProcessedWord.right}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className={`w-full max-w-2xl p-8 rounded-[24px] border transition-all ${isDarkMode ? 'bg-slate-900/60 border-slate-800 glass' : 'bg-white/80 border-slate-200 shadow-xl shadow-slate-200/50'}`}>

              {/* Playback Controls */}
              <div className="flex items-center justify-center gap-8 mb-10">
                <button
                  onClick={() => setCurrentIndex(Math.max(0, currentIndex - 10))}
                  className="p-4 rounded-2xl hover:bg-blue-500/10 hover:text-blue-500 transition-all text-slate-500"
                  title="Rewind 10 words"
                >
                  <Rewind size={28} />
                </button>

                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-20 h-20 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-xl shadow-blue-500/40 transition-all hover:scale-110 active:scale-95 group"
                >
                  {isPlaying ? (
                    <Pause size={36} fill="currentColor" />
                  ) : (
                    <Play size={36} fill="currentColor" className="ml-1.5" />
                  )}
                </button>

                <button
                  onClick={() => setCurrentIndex(Math.min(words.length - 1, currentIndex + 10))}
                  className="p-4 rounded-2xl hover:bg-blue-500/10 hover:text-blue-500 transition-all text-slate-500"
                  title="Forward 10 words"
                >
                  <FastForward size={28} />
                </button>
              </div>

              {/* Sliders Grid */}
              <div className="grid gap-8">

                {/* Progress */}
                <div className="space-y-3">
                  <div className="flex justify-between text-[10px] uppercase font-bold tracking-widest opacity-40">
                    <span>Current Position</span>
                    <span>{currentIndex.toLocaleString()} / {words.length.toLocaleString()}</span>
                  </div>
                  <div className="relative group pt-2">
                    <input
                      type="range"
                      min="0"
                      max={words.length - 1}
                      value={currentIndex}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setCurrentIndex(parseInt(e.target.value));
                      }}
                      className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-600"
                    />
                  </div>
                </div>

                {/* Speed */}
                <div className="space-y-3">
                  <div className="flex justify-between text-[10px] uppercase font-bold tracking-widest opacity-40">
                    <span>Reading Velocity</span>
                    <span className="text-blue-500">{wpm} WPM</span>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="text-[10px] font-mono opacity-30">100</span>
                    <input
                      type="range"
                      min="100"
                      max="1500"
                      step="25"
                      value={wpm}
                      onChange={(e) => setWpm(parseInt(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-600"
                    />
                    <span className="text-[10px] font-mono opacity-30">1500</span>
                  </div>
                </div>

              </div>

            </div>

            <div className={`mt-10 text-center text-xs font-medium transition-opacity duration-300 ${isPlaying ? 'opacity-0' : 'opacity-40'}`}>
              <div className="flex items-center justify-center gap-4">
                <span className="px-2 py-0.5 rounded border border-current">SPACE</span> <span>PLAY/PAUSE</span>
                <span className="px-2 py-0.5 rounded border border-current">← →</span> <span>NAVIGATE</span>
                <span className="px-2 py-0.5 rounded border border-current">↑ ↓</span> <span>VELOCITY</span>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Footer Decoration */}
      <footer className="py-8 px-6 text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-20">Antigravity Engine &bull; SpeedReader X</p>
      </footer>
    </div>
  );
}
