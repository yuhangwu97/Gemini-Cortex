import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, X, Loader2, Sparkles, AlertCircle, ScanText, Code2, Search } from 'lucide-react';

export const VisionView: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Image too large. Please select an image under 5MB.");
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSelectedImage(result);
        const base64Data = result.split(',')[1];
        setImageBase64(base64Data);
        setError(null);
        setAnalysis(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async (customPrompt?: string) => {
    if (!imageBase64 || isLoading) return;

    const promptToUse = customPrompt || prompt.trim() || "Describe this image in detail.";
    
    setIsLoading(true);
    setAnalysis(null);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imageBase64,
          prompt: promptToUse
        })
      });

      if (!response.ok) {
        throw new Error("Failed to connect to backend");
      }

      const data = await response.json();
      setAnalysis(data.text || "No analysis generated.");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze image. Is the backend running?");
    } finally {
      setIsLoading(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImageBase64(null);
    setAnalysis(null);
    setPrompt('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const QuickAction = ({ icon: Icon, label, action }: any) => (
    <button
      onClick={() => action()}
      disabled={!selectedImage || isLoading}
      className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all disabled:opacity-30 disabled:cursor-not-allowed group"
    >
      <Icon className="w-5 h-5 mb-2 text-indigo-400 group-hover:scale-110 transition-transform" />
      <span className="text-xs font-medium text-slate-300">{label}</span>
    </button>
  );

  return (
    <div className="h-full flex flex-col md:flex-row bg-transparent overflow-hidden">
      {/* Left Panel - Image Upload */}
      <div className="w-full md:w-[45%] p-6 flex flex-col border-b md:border-b-0 md:border-r border-white/5 overflow-y-auto custom-scrollbar bg-slate-950/40">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/20">
              <EyeIcon className="w-5 h-5 text-indigo-400" />
            </div>
            Vision Analysis
          </h2>
          <p className="text-slate-400 text-sm">Upload an image to unlock insights.</p>
        </div>

        <div className="flex-1 flex flex-col min-h-[300px]">
          {!selectedImage ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center p-8 cursor-pointer hover:border-indigo-500/50 hover:bg-white/5 transition-all group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-20 h-20 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-xl z-10">
                <Upload className="w-8 h-8 text-indigo-400" />
              </div>
              <p className="text-lg font-medium text-slate-200 z-10">Drop image here</p>
              <p className="text-xs text-slate-500 mt-2 z-10">or click to browse</p>
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-black/50 border border-white/10 shadow-2xl group min-h-[300px] flex items-center justify-center">
              <img src={selectedImage} alt="Preview" className="w-full h-full max-h-[50vh] object-contain" />
              <div className="absolute top-0 right-0 p-4 w-full bg-gradient-to-b from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-end">
                 <button 
                  onClick={clearImage}
                  className="p-2 bg-white/10 hover:bg-red-500/80 text-white rounded-lg backdrop-blur-md transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
        </div>

        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-3 gap-3">
             <QuickAction icon={ScanText} label="Extract Text" action={() => handleAnalyze("Extract all visible text from this image exactly as it appears.")} />
             <QuickAction icon={Code2} label="Analyze Code" action={() => handleAnalyze("Analyze the code in this image. Explain what it does and look for potential bugs.")} />
             <QuickAction icon={Search} label="Identify" action={() => handleAnalyze("Identify the main objects, landmarks, or concepts in this image.")} />
          </div>

          <div className="relative">
             <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask something specific..."
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                className="w-full bg-slate-900/50 border border-white/10 rounded-xl pl-4 pr-12 py-4 text-white focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 focus:outline-none placeholder-slate-600 transition-all"
              />
              <button
                onClick={() => handleAnalyze()}
                disabled={isLoading || !selectedImage}
                className="absolute right-2 top-2 bottom-2 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors disabled:opacity-0 disabled:pointer-events-none"
              >
                <Sparkles className="w-5 h-5" />
              </button>
          </div>
        </div>
        
        {error && (
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}
      </div>

      {/* Right Panel - Results */}
      <div className="w-full md:w-[55%] p-6 bg-transparent overflow-y-auto custom-scrollbar">
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <ImageIcon className="w-4 h-4" />
          Intelligence Output
        </h3>
        
        {isLoading ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-4">
             <div className="relative">
                <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-indigo-400 animate-pulse" />
                </div>
             </div>
             <p className="text-slate-400 animate-pulse">Analyzing visual data...</p>
          </div>
        ) : analysis ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 backdrop-blur-sm">
              <div className="prose prose-invert prose-p:text-slate-300 prose-headings:text-white max-w-none whitespace-pre-wrap leading-relaxed">
                {analysis}
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button 
                onClick={() => navigator.clipboard.writeText(analysis)}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Copy Analysis
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-600 border-2 border-dashed border-white/5 rounded-2xl bg-white/[0.02]">
            <Sparkles className="w-10 h-10 mb-4 opacity-20" />
            <p className="text-sm">Analysis results will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
};

const EyeIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
);