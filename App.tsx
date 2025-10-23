
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { Language, AppState, Progress, SummaryData, AudioData, PdfData, Voice } from './types';
import { LANGUAGES, INITIAL_PROGRESS, VOICES } from './constants';
import { generateSummary, generateAudio } from './services/geminiService';
import { FileUp, Loader, CheckCircle2, AlertTriangle, UploadCloud, X, FileText, MicVocal, ShieldCheck, Play, Pause, RotateCcw, Download, Volume2 } from 'lucide-react';

marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: false,
  mangle: false,
});

declare global {
  interface Window {
    VANTA: any;
  }
}

const FileUploader: React.FC<{
  onSummarize: (file: File) => void;
  processing: boolean;
  error: string | null;
  clearError: () => void;
  selectedLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}> = ({ onSummarize, processing, error, clearError, selectedLanguage, onLanguageChange }) => {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); e.stopPropagation();
    if (!processing) setDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); e.stopPropagation();
    setDragging(false);
  };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); e.stopPropagation();
  };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); e.stopPropagation();
    setDragging(false);
    if (!processing && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
      clearError();
    }
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      clearError();
    }
  };

  const handleSummarize = () => {
    if (file && !processing) {
      onSummarize(file);
    }
  };
  
  const removeFile = () => {
    setFile(null);
  };
  
  return (
    <div className="w-full max-w-lg mx-auto">
      <h2 className="text-2xl font-bold text-center mb-8 text-gray-100 flex items-center justify-center gap-2"><FileUp size={28} /> Academic Paper Summarizer</h2>
      
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-center mb-4 text-gray-300">1. Select Language</h3>
        <div className="flex justify-center bg-gray-900/50 p-2 rounded-xl">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => onLanguageChange(lang)}
              disabled={processing}
              className={`px-4 py-2 w-full text-center rounded-lg text-sm font-semibold transition-all duration-300 ${
                selectedLanguage.code === lang.code ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'bg-transparent text-gray-400 hover:bg-gray-800'
              }`}
            >
              {lang.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-8">
        <h3 className="text-lg font-semibold text-center mb-4 text-gray-300">2. Upload PDF</h3>
        {!file ? (
            <div
                onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop}
                className={`relative p-8 border-2 border-dashed rounded-2xl transition-all duration-300 ${
                dragging ? 'border-blue-500 bg-blue-900/20' : 'border-gray-600 bg-gray-900/50'
                }`}
            >
                <div className="flex flex-col items-center justify-center text-center">
                    <UploadCloud className={`mb-4 transition-transform duration-300 ${dragging ? 'scale-110 text-blue-400' : 'text-gray-400'}`} size={48} />
                    <p className="text-gray-300">Drag & drop your PDF here</p>
                    <p className="text-gray-500 my-2">or</p>
                    <label htmlFor="file-upload" className="cursor-pointer bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">
                        Browse File
                    </label>
                    <input id="file-upload" type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} disabled={processing} />
                </div>
            </div>
        ) : (
            <div className="p-4 bg-gray-800/70 rounded-lg flex items-center justify-between animate-fade-in">
                <div className="flex items-center gap-3 overflow-hidden">
                    <FileText size={24} className="text-blue-400 flex-shrink-0" />
                    <span className="truncate text-gray-200" title={file.name}>{file.name}</span>
                </div>
                <button onClick={removeFile} disabled={processing} className="p-1 rounded-full hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed">
                    <X size={18} />
                </button>
            </div>
        )}
      </div>

      <button
        onClick={handleSummarize}
        disabled={!file || processing}
        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:opacity-90 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden flex items-center justify-center"
      >
        <span className="absolute inset-0 bg-white/20 animate-shine" style={{ backgroundSize: '200% 100%' }}></span>
        {processing ? (
            <><Loader className="animate-spin mr-2" /> Processing...</>
        ) : (
            'Summarize & Analyze'
        )}
      </button>

      {error && (
        <div className="mt-4 p-4 bg-red-900/50 border border-red-700 rounded-lg flex items-center justify-between">
          <div className="flex items-center">
            <AlertTriangle className="text-red-400 mr-3" />
            <span className="text-red-300">{error}</span>
          </div>
          <button onClick={clearError} className="p-1 rounded-full hover:bg-red-800/50">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
};

const ProgressTracker: React.FC<{ progress: Progress }> = ({ progress }) => {
  const steps = Object.keys(progress) as (keyof Progress)[];
  const completedSteps = steps.filter(step => progress[step] === 'completed').length;
  const totalSteps = steps.length;
  const percentage = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;
  
  const getIcon = (status: Progress[keyof Progress]) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="text-green-400" />;
      case 'in_progress': return <Loader className="animate-spin text-blue-400" />;
      case 'error': return <AlertTriangle className="text-red-400" />;
      default: return <div className="w-5 h-5 border-2 border-gray-500 rounded-full" />;
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-gray-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/10">
      <h3 className="text-lg font-semibold mb-4 text-center">Extraction Progress</h3>
      <div className="w-full bg-gray-700 rounded-full h-2.5 mb-4">
        <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${percentage}%`, transition: 'width 0.5s ease-in-out' }}></div>
      </div>
      <div className="space-y-3">
        {steps.map(step => (
          <div key={step} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
            <span className="capitalize text-gray-300">{step.replace(/_/g, ' ')}</span>
            {getIcon(progress[step])}
          </div>
        ))}
      </div>
    </div>
  );
};

const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
};

const createWavBlob = (audioBase64: string): Blob => {
    // Gemini TTS provides 16-bit PCM, 1 channel, 24000 sample rate
    const sampleRate = 24000;
    const numChannels = 1;
    const bitsPerSample = 16;

    // Decode base64
    const byteCharacters = atob(audioBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const pcmData = new Uint8Array(byteNumbers);

    const dataSize = pcmData.length;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(view, 8, 'WAVE');

    // fmt sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size for PCM
    view.setUint16(20, 1, true); // AudioFormat (1=PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true); // ByteRate
    view.setUint16(32, numChannels * (bitsPerSample / 8), true); // BlockAlign
    view.setUint16(34, bitsPerSample, true);

    // data sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    // Write PCM data
    new Uint8Array(buffer, 44).set(pcmData);

    return new Blob([view], { type: 'audio/wav' });
};

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0:00';
  }
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainingSeconds = wholeSeconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const AudioPlayer: React.FC<{ src: string; voiceName?: string; onDownload: () => void }> = ({ src, voiceName, onDownload }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(audio.duration || 0);
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [src]);

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
  };

  const handleScrub = (value: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(duration)) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    if (!isPlaying) {
      audio.play();
    }
  };

  const handleVolumeChange = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = value;
    setVolume(value);
  };

  return (
    <div className="bg-gradient-to-r from-green-900/60 to-emerald-800/40 border border-green-700/60 rounded-2xl p-6 shadow-xl space-y-4">
      <audio ref={audioRef} src={src} preload="metadata" />
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={togglePlayback}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/30 text-emerald-100 hover:bg-emerald-500/40 transition-colors border border-emerald-400/40"
            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
          >
            {isPlaying ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => handleScrub(Number(e.target.value))}
              disabled={!Number.isFinite(duration) || duration === 0}
              className="w-full accent-emerald-300 disabled:opacity-40"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-emerald-100/80">
              <span>{formatTime(currentTime)}</span>
              <span>-{formatTime(Math.max((duration || 0) - currentTime, 0))}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm text-emerald-100/80">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleRestart}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/40 px-3 py-2 hover:bg-emerald-500/20 transition-colors"
            >
              <RotateCcw size={18} /> Restart
            </button>
            <div className="flex items-center gap-2">
              <Volume2 size={18} />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-28 accent-emerald-300"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 justify-start sm:justify-end">
            {voiceName && (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-900/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-100/90">
                Voice: {voiceName}
              </span>
            )}
            <button
              onClick={onDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-3 py-2 font-semibold text-emerald-100 hover:bg-emerald-500/30 transition-colors"
            >
              <Download size={18} /> Download WAV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ResultsDisplay: React.FC<{ summary: SummaryData; language: Language; onRestart: () => void }> = ({ summary, language, onRestart }) => {
  const [audioData, setAudioData] = useState<AudioData | null>(null);
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string|null>(null);
  const [selectedVoice, setSelectedVoice] = useState<Voice>(VOICES[0]);
  const renderedSummary = useMemo(() => {
    const rawHtml = marked.parse(summary.finalSummary || '') as string;
    return DOMPurify.sanitize(rawHtml);
  }, [summary.finalSummary]);

  const handleGenerateAudio = async () => {
    setAudioLoading(true);
    setAudioError(null);
    if (audioBlobUrl) {
      URL.revokeObjectURL(audioBlobUrl);
      setAudioBlobUrl(null);
    }
    try {
      const result = await generateAudio(summary.finalSummary, language, selectedVoice.name);
      const wavBlob = createWavBlob(result.audioBase64);
      const url = URL.createObjectURL(wavBlob);
      setAudioData({ ...result, audioBlob: wavBlob, voiceName: selectedVoice.name });
      setAudioBlobUrl(url);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Failed to generate audio');
    } finally {
      setAudioLoading(false);
    }
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const handleDownloadSummary = () => {
    const blob = new Blob([summary.finalSummary], { type: 'text/markdown;charset=utf-8' });
    downloadFile(blob, 'summary.md');
  };

  const handleDownloadAudio = () => {
    if (audioData?.audioBlob) {
      downloadFile(audioData.audioBlob, 'summary.wav');
    }
  };


  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-400">
          Summary Complete
        </h1>
        <p className="text-gray-400 mt-2">Here are the extracted insights from your document.</p>
      </div>

      <div className="flex items-start gap-4 rounded-2xl border border-blue-700/50 bg-blue-900/20 p-5 shadow-inner">
        <div className="rounded-full bg-blue-800/60 p-2 text-blue-200">
          <ShieldCheck size={24} />
        </div>
        <div className="text-left">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-200/90">Privacy reassurance</p>
          <p className="mt-1 text-sm text-blue-100/80">
            We never store your files or summaries. Keep this tab open if you want to refer back to these results later.
          </p>
        </div>
      </div>

      <div className="bg-gray-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/10">
        <h3 className="text-xl font-semibold mb-4 text-blue-300">Paper Metadata</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-300">
          <div><strong>Title:</strong> {summary.metadata.title}</div>
          <div><strong>Authors:</strong> {summary.metadata.authors}</div>
          <div><strong>Field:</strong> {summary.metadata.field}</div>
          <div><strong>Year:</strong> {summary.metadata.year}</div>
        </div>
      </div>

        <div className="bg-gray-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/10">
        <h3 className="text-xl font-semibold mb-4 text-purple-300">Generated Summary</h3>
        <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-gray-100" dangerouslySetInnerHTML={{ __html: renderedSummary }}></div>
      </div>
      
       <div className="bg-gray-900/50 backdrop-blur-md p-6 rounded-2xl border border-white/10">
        <h3 className="text-xl font-semibold mb-4 text-green-300">Audio Summary</h3>
        {!audioBlobUrl && !audioLoading && (
           <div className="space-y-6">
              <div>
                 <label className="block text-sm font-medium text-gray-300 mb-3">Select Voice</label>
                 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {VOICES.map(voice => (
                        <button 
                            key={voice.name}
                            onClick={() => setSelectedVoice(voice)}
                            className={`p-3 text-center rounded-lg border-2 transition-all duration-200 ${selectedVoice.name === voice.name ? 'border-green-500 bg-green-900/40' : 'border-gray-600 bg-gray-800/50 hover:border-gray-500'}`}
                        >
                            <div className="font-semibold">{voice.name}</div>
                            <div className="text-xs text-gray-400">{voice.gender}</div>
                        </button>
                    ))}
                 </div>
              </div>
            <button onClick={handleGenerateAudio} className="w-full flex items-center justify-center gap-2 bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 transition-colors">
              <MicVocal size={20} /> Generate Audio
            </button>
          </div>
        )}
        {audioLoading && <div className="flex items-center justify-center text-green-400"><Loader className="animate-spin mr-2" /> Generating audio...</div>}
        {audioError && <div className="text-red-400 text-center">{audioError}</div>}
        {audioBlobUrl && (
          <AudioPlayer
            src={audioBlobUrl}
            voiceName={audioData?.voiceName || selectedVoice.name}
            onDownload={handleDownloadAudio}
          />
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-center">
        <button onClick={handleDownloadSummary} className="bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:opacity-90 transition-opacity">Download Summary (MD)</button>
        <button onClick={onRestart} className="bg-gray-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-gray-600 transition-colors">Summarize Another</button>
      </div>
    </div>
  );
};


const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('upload');
  const [language, setLanguage] = useState<Language>(LANGUAGES[0]);
  const [pdfData, setPdfData] = useState<PdfData | null>(null);
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [progress, setProgress] = useState<Progress>(INITIAL_PROGRESS);
  const [error, setError] = useState<string | null>(null);
  const [processingFile, setProcessingFile] = useState(false);
  
  const vantaRef = useRef(null);
  const [vantaEffect, setVantaEffect] = useState<any>(null);

  useEffect(() => {
    if (!vantaEffect && vantaRef.current) {
        setVantaEffect(window.VANTA.BIRDS({
            el: vantaRef.current,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200.00,
            minWidth: 200.00,
            scale: 1.00,
            scaleMobile: 1.00,
            backgroundColor: 0xd1117,
            color1: 0x4d4da6,
            color2: 0x823c9e,
            quantity: 3.00,
            birdSize: 1.20,
        }));
    }
    return () => {
        if (vantaEffect) vantaEffect.destroy();
    };
  }, [vantaEffect]);

  const resetState = useCallback(() => {
    setAppState('upload');
    setLanguage(LANGUAGES[0]);
    setPdfData(null);
    setSummaryData(null);
    setProgress(INITIAL_PROGRESS);
    setError(null);
    setProcessingFile(false);
  }, []);

  const handleFileUpload = async (file: File) => {
    setError(null);
    if (file.type !== 'application/pdf') {
      setError('Invalid file type. Please upload a PDF.');
      return;
    }
    if (file.size < 5000) {
      setError('File is too small. Please upload a valid academic paper.');
      return;
    }
    setProcessingFile(true);
    try {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = (reader.result as string)?.split(',')[1];
            if (!base64String) {
                 setError('Failed to read file content.');
                 setProcessingFile(false);
                 return;
            }
            setPdfData({ base64: base64String, mimeType: file.type });
            setAppState('processing');
        };
        reader.onerror = () => {
            setError('Error reading file.');
            setProcessingFile(false);
        };
        reader.readAsDataURL(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process PDF.');
      setProcessingFile(false);
    }
  };

  useEffect(() => {
    if (appState === 'processing' && pdfData) {
      const runSummarization = async () => {
        try {
          const summary = await generateSummary(pdfData, language, (step) => {
            setProgress(prev => ({...prev, [step]: 'in_progress'}));
          }, (step) => {
             setProgress(prev => ({...prev, [step]: 'completed'}));
          });
          setSummaryData(summary);
          setAppState('results');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'An unexpected error occurred during summarization.');
          setAppState('upload'); // Go back to upload state on error
        } finally {
            setProcessingFile(false);
        }
      };
      runSummarization();
    }
  }, [appState, pdfData, language]);

  const renderContent = () => {
    switch (appState) {
      case 'upload':
        return <FileUploader 
            onSummarize={handleFileUpload} 
            processing={processingFile} 
            error={error} 
            clearError={() => setError(null)}
            selectedLanguage={language}
            onLanguageChange={setLanguage}
            />;
      case 'processing':
        return <ProgressTracker progress={progress} />;
      case 'results':
        return summaryData ? <ResultsDisplay summary={summaryData} language={language} onRestart={resetState}/> : <Loader className="animate-spin" />;
      default:
        return <div>Something went wrong.</div>;
    }
  };

  return (
    <>
      <div ref={vantaRef} className="fixed inset-0 -z-10 h-full w-full bg-gray-950"></div>
      <main className="min-h-screen w-full flex flex-col items-center justify-center p-4">
        <div className="relative z-10 w-full">
           <div className="absolute top-1/2 left-1/2 w-[90%] md:w-[60%] lg:w-[40%] h-48 -translate-x-1/2 -translate-y-1/2 bg-purple-600/30 opacity-50 blur-3xl rounded-full"></div>
          <div className="relative z-20 transition-all duration-500">
            {renderContent()}
          </div>
        </div>
      </main>
    </>
  );
};

export default App;
