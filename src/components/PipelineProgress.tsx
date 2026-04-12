import React from 'react';
import { motion } from 'motion/react';

export type AgentStatus = 'idle' | 'running' | 'completed' | 'error';

export interface Stage {
  id: string;
  title: string;
  description: string;
  status: AgentStatus;
}

interface PipelineProgressProps {
  stages: Stage[];
  error?: string | null;
  onReset?: () => void;
  isMobile?: boolean;
}

export function PipelineProgress({ stages, error, onReset, isMobile }: PipelineProgressProps) {
  return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>

      {/* HEADER */}
      <div style={{ marginBottom: 48 }}>
        <div className="rule" style={{ marginBottom: 18 }} />
        <h2 className="t-display" style={{ fontSize: '2.6rem', color:'#111' }}>
          Processing
        </h2>
        <p className="t-mono" style={{ color:'#999', marginTop:10, letterSpacing:'0.08em' }}>
          RUNNING 4-STAGE PIPELINE
        </p>
        <div className="rule" style={{ marginTop: 18 }} />
      </div>

      {/* STAGES */}
      <div style={{ display:'flex', flexDirection:'column' }}>
        {stages.map((stage, index) => (
          <motion.div 
            key={stage.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div style={{
              display:'flex', alignItems:'flex-start', gap: 18,
              padding:'20px 0',
              borderBottom: index < stages.length-1 ? '1px solid #EEEEEE' : 'none'
            }}>
              {/* Dot + number */}
              <div style={{ display:'flex', alignItems:'center', gap: 10, flexShrink:0 }}>
                <div className={`status-dot ${
                  stage.status==='completed' ? 'done' :
                  stage.status==='running'   ? 'running' :
                  stage.status==='error'     ? 'error' : 'idle'
                }`} />
                <span className="t-mono" style={{
                  color: stage.status==='idle' ? '#CCCCCC' : '#111111', minWidth:22
                }}>
                  {String(index+1).padStart(2,'0')}
                </span>
              </div>
              {/* Title + desc */}
              <div style={{ flex:1 }}>
                <div style={{
                  fontFamily:'var(--font-display)',
                  fontWeight:600, fontSize:'1rem',
                  letterSpacing:'0.08em', textTransform:'uppercase',
                  color: stage.status==='idle' ? '#CCCCCC' : '#111111',
                  marginBottom: 4
                }}>
                  {stage.title}
                </div>
                <p className="t-body" style={{
                  fontSize:'0.8rem',
                  color: stage.status==='idle' ? '#DDDDDD' : '#888'
                }}>
                  {stage.description}
                </p>
              </div>
              {/* Right status */}
              {stage.status==='running' && (
                <div style={{
                  width:14, height:14, flexShrink:0, marginTop:4,
                  border:'1.5px solid #111111', borderTopColor:'transparent',
                  borderRadius:'50%', animation:'spin 0.8s linear infinite'
                }} />
              )}
              {stage.status==='completed' && (
                <span className="t-mono" style={{ color:'#1A6B3A', marginTop:4 }}>Done</span>
              )}
              {stage.status==='error' && (
                <span className="t-mono" style={{ color:'#CC2200', marginTop:4 }}>Error</span>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* ERROR MESSAGE (Glassmorphic Popup) */}
      {error && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(255, 255, 255, 0.4)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          zIndex: 9999,
          padding: isMobile ? 16 : 24
        }}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            style={{ 
              width: '100%',
              maxWidth: 440,
              padding: isMobile ? 24 : 32, 
              background: 'rgba(255, 255, 255, 0.85)', 
              border: '1px solid rgba(255, 255, 255, 0.5)', 
              borderRadius: 16,
              boxShadow: '0 24px 48px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.02)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ 
                width: 40, height: 40, borderRadius: '50%', background: '#FFF0F0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#CC2200', fontSize: '1.2rem', fontWeight: 'bold', flexShrink: 0
              }}>!</div>
              <h3 className="t-display" style={{ fontSize: isMobile ? '1.2rem' : '1.4rem', color: '#111', margin: 0 }}>
                Processing Failed
              </h3>
            </div>
            <p className="t-body" style={{ color: '#555', fontSize: isMobile ? '0.85rem' : '0.95rem', marginBottom: 24, lineHeight: 1.5 }}>
              {error}
            </p>
            {onReset && (
              <button 
                onClick={onReset}
                className="b-btn"
                style={{ 
                  width: '100%', padding: '12px 16px', fontSize: '0.9rem',
                  background: '#111', color: '#FFF', border: 'none',
                  borderRadius: 8, cursor: 'pointer', fontWeight: 600
                }}
              >
                Try Again
              </button>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
