import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Activity, Radio, Volume2 } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createBlob, decodeAudioData, decode } from '../utils/audioUtils';

export const LiveView: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcripts, setTranscripts] = useState<{role: 'user' | 'model', text: string}[]>([]);
  
  // Persistent refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const currentInputTranscription = useRef('');
  const currentOutputTranscription = useRef('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => { stopSession(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  const stopSession = async () => {
    if (sessionRef.current) sessionRef.current = null;
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (inputAudioContextRef.current) {
      await inputAudioContextRef.current.close();
      inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      await outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }
    
    sourcesRef.current.forEach(source => source.stop());
    sourcesRef.current.clear();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }

    setIsConnected(false);
    setIsConnecting(false);
    setVolume(0);
  };

  const startSession = async () => {
    setIsConnecting(true);
    setTranscripts([]);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioContextClass({ sampleRate: 16000 });
      const outputCtx = new AudioContextClass({ sampleRate: 24000 });
      
      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;
      const outputNode = outputCtx.createGain();
      outputNode.connect(outputCtx.destination);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsConnecting(false);
            
            const source = inputCtx.createMediaStreamSource(stream);
            sourceNodeRef.current = source;
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
              setVolume(Math.min(Math.sqrt(sum / inputData.length) * 5, 1));

              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => session.sendRealtimeInput({ media: pcmBlob }));
            };
            
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Audio
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNode);
              source.addEventListener('ended', () => sourcesRef.current.delete(source));
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            // Handle Transcripts
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              currentOutputTranscription.current += text;
            } else if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              currentInputTranscription.current += text;
            }

            if (message.serverContent?.turnComplete) {
              if (currentInputTranscription.current) {
                 setTranscripts(prev => [...prev, { role: 'user', text: currentInputTranscription.current }]);
                 currentInputTranscription.current = '';
              }
              if (currentOutputTranscription.current) {
                 setTranscripts(prev => [...prev, { role: 'model', text: currentOutputTranscription.current }]);
                 currentOutputTranscription.current = '';
              }
            }

            if (message.serverContent?.interrupted) {
               sourcesRef.current.forEach(s => s.stop());
               sourcesRef.current.clear();
               nextStartTimeRef.current = 0;
               currentOutputTranscription.current = '';
            }
          },
          onclose: () => stopSession(),
          onerror: (err) => { console.error(err); stopSession(); }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: "You are a helpful, witty AI. Keep responses punchy and conversational."
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (error) {
      console.error(error);
      stopSession();
    }
  };

  return (
    <div className="h-full flex flex-col items-center relative overflow-hidden bg-transparent">
      {/* Transcript Overlay - Dynamic list of previous turns */}
      <div className="flex-1 w-full max-w-3xl px-6 py-8 overflow-y-auto custom-scrollbar flex flex-col justify-end space-y-4 relative z-10" ref={scrollRef}>
        {transcripts.map((t, i) => (
          <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl backdrop-blur-md border ${
              t.role === 'user' 
                ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-100 rounded-tr-none' 
                : 'bg-white/5 border-white/10 text-white rounded-tl-none'
            }`}>
              <p className="text-lg font-medium leading-snug">{t.text}</p>
            </div>
          </div>
        ))}
        {transcripts.length === 0 && isConnected && (
            <div className="text-center text-slate-500 mt-auto mb-10">
                <p>Listening...</p>
            </div>
        )}
      </div>

      {/* Control Area */}
      <div className="w-full bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent p-8 flex flex-col items-center justify-center relative z-20">
        
        {/* Visualizer */}
        <div className="relative mb-8">
           {/* Glow rings */}
           {isConnected && (
            <>
              <div className="absolute inset-0 bg-indigo-500 blur-3xl opacity-20 animate-pulse-slow"></div>
              <div 
                className="absolute inset-0 rounded-full border border-indigo-400/30 transition-all duration-75"
                style={{ transform: `scale(${1 + volume * 0.8})` }}
              />
              <div 
                className="absolute inset-0 rounded-full border border-indigo-300/10 transition-all duration-75 delay-75"
                style={{ transform: `scale(${1 + volume * 1.5})` }}
              />
            </>
           )}

           <button
            onClick={isConnected ? stopSession : startSession}
            disabled={isConnecting}
            className={`
              relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl z-10
              ${isConnected 
                ? 'bg-gradient-to-br from-indigo-500 to-purple-600 shadow-indigo-500/50 scale-100' 
                : 'bg-slate-800 border border-white/10 hover:bg-slate-700 hover:scale-105'}
            `}
          >
            {isConnecting ? (
              <Activity className="w-10 h-10 text-white animate-spin" />
            ) : isConnected ? (
              <Volume2 className="w-10 h-10 text-white animate-pulse" />
            ) : (
              <Mic className="w-10 h-10 text-slate-400" />
            )}
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
            <h3 className={`text-xl font-bold tracking-tight ${isConnected ? 'text-white' : 'text-slate-400'}`}>
                {isConnecting ? 'Establishing Uplink...' : isConnected ? 'Live Connection Active' : 'Initialize Voice Mode'}
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-slate-600'}`} />
                {isConnected ? 'LATENCY: <100ms' : 'STANDBY'}
            </div>
        </div>

      </div>
    </div>
  );
};