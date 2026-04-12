import React, { useState, useEffect } from 'react';
import { RotateCcw, MessageSquare, X } from 'lucide-react';
import { IngestionArea } from './components/IngestionArea';
import { PipelineProgress, AgentStatus } from './components/PipelineProgress';
import { Dashboard } from './components/Dashboard';
import { Chat } from './components/Chat';
import { 
  extractContent, 
  parseEntities, 
  enrichEntities, 
  generateSummary, 
  createChatSession,
  EnrichedEntity
} from './services/gemini';
import { Chat as ChatSession } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { SplitPane } from './components/SplitPane';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

export default function App() {
  const [appState, setAppState] = useState<'ingestion' | 'processing' | 'dashboard'>('ingestion');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stages, setStages] = useState([
    { id: 'agent1', title: 'Extraction', description: 'Raw text & data', status: 'idle' as AgentStatus },
    { id: 'agent2', title: 'Parsing', description: 'Entities & metrics', status: 'idle' as AgentStatus },
    { id: 'agent3', title: 'Enrichment', description: 'Context grounding', status: 'idle' as AgentStatus },
    { id: 'agent4', title: 'Insights', description: 'Executive summary', status: 'idle' as AgentStatus },
  ]);
  
  const [summary, setSummary] = useState('');
  const [entities, setEntities] = useState<EnrichedEntity[]>([]);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [rawData, setRawData] = useState<any>(null);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (showMobileChat) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showMobileChat]);

  const updateStage = (id: string, status: AgentStatus) => {
    setStages(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  };

  const handleStart = async (input: File[] | string) => {
    setAppState('processing');
    setErrorMsg(null);
    setStages(prev => prev.map(s => ({ ...s, status: 'idle' })));
    
    try {
      updateStage('agent1', 'running');
      const rawText = await extractContent(input);
      
      const isFile = typeof input !== 'string';
      const files = isFile ? (input as File[]) : [];
      const fileInfo = isFile ? {
        fileName: files.length > 1 ? `${files.length} Files Processed` : files[0].name,
        fileSize: files.reduce((acc, f) => acc + f.size, 0),
        fileType: files.length > 1 ? 'Multiple Types' : files[0].type
      } : {
        fileName: 'Text Input',
        fileSize: new Blob([input]).size,
        fileType: 'text/plain'
      };

      updateStage('agent1', 'completed');

      updateStage('agent2', 'running');
      const parsedEntities = await parseEntities(rawText);
      updateStage('agent2', 'completed');

      updateStage('agent3', 'running');
      const enriched = await enrichEntities(parsedEntities);
      setEntities(enriched);
      updateStage('agent3', 'completed');

      updateStage('agent4', 'running');
      const genSummary = await generateSummary(rawText, enriched);
      setSummary(genSummary);
      updateStage('agent4', 'completed');

      const session = createChatSession(rawText, genSummary);
      setChatSession(session);
      
      // Extract grounding links from enriched entities
      const groundingLinks = enriched
        .filter(e => e.context && e.context.includes('http'))
        .map(e => {
          const urlMatch = e.context.match(/https?:\/\/[^\s]+/);
          return urlMatch ? { url: urlMatch[0], title: e.name } : null;
        })
        .filter(Boolean);
      
      setRawData({
        ...fileInfo,
        fullText: rawText,
        grounding: groundingLinks 
      });

      setTimeout(() => setAppState('dashboard'), 800);
    } catch (error: any) {
      console.error("Pipeline failed", error);
      let message = error?.message || "An unexpected error occurred during processing.";
      if (message.includes("token count exceeds the maximum")) {
        message = "The file is too large to process. Please try a smaller file or a text-based format.";
      }
      setErrorMsg(message);
      setStages(prev => prev.map(s => s.status === 'running' ? { ...s, status: 'error' } : s));
    }
  };

  const handleReset = () => {
    setAppState('ingestion');
    setErrorMsg(null);
    setStages(prev => prev.map(s => ({ ...s, status: 'idle' })));
    setSummary('');
    setEntities([]);
    setChatSession(null);
    setRawData(null);
  };

  return (
    <div style={{ height:'100vh', width:'100%', overflow:'hidden', display:'flex', flexDirection:'column', background:'#FFFFFF', color:'#111111' }}>

      {/* ── HEADER ── */}
      <header style={{
        borderBottom: '1px solid #111111',
        background: '#FFFFFF',
        flexShrink: 0,
        zIndex: 40
      }}>
        <div style={{
          padding: isMobile ? '0 20px' : '0 40px',
          width: '100%',
          height: 54,
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          {/* Logo */}
          <div style={{ display:'flex', alignItems:'center', gap: 18 }}>
            {/* 2×2 logomark: diagonal filled squares */}
            <div style={{
              display:'grid', gridTemplateColumns:'1fr 1fr',
              gap: 2, width: 20, height: 20, flexShrink: 0
            }}>
              <div style={{ background:'#111111' }} />
              <div style={{ border:'1px solid #111111' }} />
              <div style={{ border:'1px solid #111111' }} />
              <div style={{ background:'#111111' }} />
            </div>
            <span style={{
              fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 700,
              fontSize:'1rem', letterSpacing:'0.02em', color:'#0D0D0D'
            }}>
              ByteScan
            </span>
            {!isMobile && (
              <>
                <div style={{ width:1, height:16, background:'#DDDDDD', marginLeft: 4 }} />
                <span className="t-label" style={{
                  color:'#AAAAAA', fontSize:'0.6rem'
                }}>
                  DATA INTELLIGENCE
                </span>
              </>
            )}
          </div>

          {/* Right side nav */}
          <div style={{ display:'flex', alignItems:'center', gap: 24 }}>
            {!isMobile && (
              <span className="t-label" style={{ color:'#999', fontSize:'0.6rem' }}>
                Powered by Gemini 2.5 Flash
              </span>
            )}
            {appState === 'dashboard' && (
              <button onClick={handleReset} className="b-btn"
                style={{ padding:'7px 16px', fontSize:'0.7rem' }}>
                New Analysis
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <AnimatePresence mode="wait">

          {appState === 'ingestion' && (
            <motion.div
              key="ingestion"
              initial={{ opacity:0, y:20 }}
              animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:-20 }}
              transition={{ duration:0.4, ease:[0.23,1,0.32,1] }}
              style={{ height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}
            >
              {/* Upload area */}
              <div className="page-width" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: isMobile ? '16px 20px' : '24px 40px', minHeight: 'min-content' }}>
                <div style={{ width: '100%', paddingBottom: '24px' }}>
                  <IngestionArea onStart={handleStart} isMobile={isMobile} />
                </div>
              </div>
            </motion.div>
          )}

          {appState === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity:0, scale:0.97 }}
              animate={{ opacity:1, scale:1 }}
              exit={{ opacity:0, scale:1.03 }}
              transition={{ duration:0.4, ease:[0.23,1,0.32,1] }}
              style={{
                height: '100%', display:'flex', alignItems:'center',
                justifyContent:'center'
              }}
            >
              <div className="page-width" style={{ padding: isMobile ? '20px' : '40px', width: '100%' }}>
                <PipelineProgress stages={stages} error={errorMsg} onReset={handleReset} isMobile={isMobile} />
              </div>
            </motion.div>
          )}

          {appState === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity:0, y:20 }}
              animate={{ opacity:1, y:0 }}
              transition={{ duration:0.5, ease:[0.23,1,0.32,1] }}
              style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
                {isMobile ? (
                  <>
                    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '24px 24px 90px 24px' }}>
                      <Dashboard summary={summary} entities={entities} data={rawData} onReset={handleReset} isMobile={isMobile} />
                    </div>
                    
                    {/* Floating Chat Button */}
                    <button
                      onClick={() => setShowMobileChat(true)}
                      className="pulse-target touch-base"
                      style={{
                        position: 'absolute',
                        bottom: 24,
                        right: 24,
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        background: '#111111',
                        color: '#FFFFFF',
                        border: 'none',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        zIndex: 50
                      }}
                    >
                      <MessageSquare size={24} />
                    </button>

                    {/* Mobile Chat Overlay */}
                    <AnimatePresence>
                      {showMobileChat && (
                        <motion.div
                          initial={{ opacity: 0, x: '100%' }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: '100%' }}
                          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                          style={{
                            position: 'absolute',
                            top: 0, left: 0, right: 0, bottom: 0,
                            background: '#FFFFFF',
                            zIndex: 100,
                            display: 'flex',
                            flexDirection: 'column'
                          }}
                        >
                          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: '#FAFAFA' }}>
                            <Chat chatSession={chatSession} onClose={() => setShowMobileChat(false)} />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <SplitPane
                    initialLeftWidth={65}
                    left={
                      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '24px 0 24px 24px' }}>
                        <Dashboard summary={summary} entities={entities} data={rawData} onReset={handleReset} />
                      </div>
                    }
                    right={
                      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: '#FAFAFA' }}>
                        <Chat chatSession={chatSession} />
                      </div>
                    }
                  />
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
