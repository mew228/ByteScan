import React, { useState, useRef } from 'react';
import { Upload, Camera, FileText, ArrowRight, Folder } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface IngestionAreaProps {
  onStart: (input: File[] | string) => void;
  isMobile?: boolean;
}

export function IngestionArea({ onStart, isMobile }: IngestionAreaProps) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
      setText('');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
      setText('');
    }
  };

  const handleSubmit = () => {
    if (files.length > 0) {
      onStart(files);
    } else if (text.trim()) {
      onStart(text);
    }
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', width: '100%' }}>

      {/* HERO HEADLINE */}
      <div style={{ marginBottom: isMobile ? 12 : 24 }}>
        <div className="rule" style={{ marginBottom: isMobile ? 10 : 16 }} />
        <h1 className="t-display"
          style={{
            fontSize: isMobile ? '2.2rem' : 'clamp(2.5rem, 5vw, 4rem)',
            color: '#111111', marginBottom: isMobile ? 6 : 12, lineHeight: 0.9
          }}>
          Analyze<br />Anything.
        </h1>
        <p className="t-body" style={{ maxWidth: 400, fontSize: isMobile ? '0.8rem' : '0.9rem' }}>
          Upload a document, image, or paste raw text.
          ByteScan extracts, parses, and summarizes insights
          through a four-stage AI pipeline.
        </p>
        <div className="rule" style={{ marginTop: isMobile ? 10 : 16 }} />
      </div>

      {/* UPLOAD CARD */}
      <div className="b-card" style={{ overflow:'hidden' }}>

        {/* Method label bar */}
        {!isMobile && (
          <div style={{
            borderBottom: '1px solid #111111',
            padding: '8px 16px',
            display: 'flex', alignItems: 'center', gap: 6
          }}>
            <span className="t-label" style={{ color:'#AAAAAA', marginRight: 14 }}>
              Method
            </span>
            {['File', 'Paste', 'Camera'].map(m => (
              <span key={m} className="t-label" style={{
                color: '#111111', padding: '2px 10px',
                border: '1px solid #111111',
                fontSize: '0.62rem', cursor: 'default'
              }}>{m}</span>
            ))}
          </div>
        )}

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          style={{
            minHeight: isMobile ? 120 : 160, padding: isMobile ? '12px 16px' : '24px 32px',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            background: isDragging ? '#F7F7F7' : '#FFFFFF',
            transition: 'background 0.2s', cursor: 'default'
          }}
        >

          {files.length > 0 ? (
            <div style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 180, overflowY: 'auto' }}>
              <AnimatePresence>
                {files.map((f, idx) => (
                  <motion.div
                    key={`${f.name}-${idx}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      width: '100%', padding: '12px 16px',
                      border: '1px solid #DDDDDD', background: '#FAFAFA', gap: 12
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                      <div style={{
                        width: 32, height: 32, background: '#FFFFFF',
                        border: '1px solid #DDDDDD', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <FileText style={{ width: 14, height: 14, color: '#111111' }} />
                      </div>
                      <div style={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                        <div style={{
                          fontFamily: 'var(--font-display)', fontWeight: 700,
                          fontSize: '0.82rem', letterSpacing: '0.02em',
                          textTransform: 'uppercase', color: '#111111', marginBottom: 2,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                        }} title={f.name}>
                          {f.name}
                        </div>
                        <div className="t-mono" style={{ color: '#999', fontSize: '0.6rem' }}>
                          {(f.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setFiles(files.filter((_, i) => i !== idx));
                      }}
                      className="t-label"
                      style={{
                        color: '#111111', border: '1px solid #111111', flexShrink: 0,
                        background: 'transparent', padding: '4px 10px',
                        cursor: 'pointer', fontSize: '0.55rem', transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = '#111111';
                        e.currentTarget.style.color = '#FFFFFF';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = '#111111';
                      }}
                    >
                      Remove
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div style={{
              display:'flex', flexDirection:'column',
              alignItems:'center', gap: 22, width:'100%'
            }}>
              {/* Upload / Camera icon buttons */}
              <div style={{ display:'flex', gap: 10 }}>
                {[
                  { ref: fileInputRef, Icon: Upload, label: 'File' },
                  { ref: folderInputRef, Icon: Folder, label: 'Folder' },
                  { ref: cameraInputRef, Icon: Camera, label: 'Camera' }
                ].map(({ ref, Icon, label }) => (
                  <button
                    key={label}
                    title={label}
                    onClick={() => ref.current?.click()}
                    style={{
                      width:48, height:48,
                      border:'1px solid #111111', background:'transparent',
                      display:'flex', alignItems:'center', justifyContent:'center',
                      cursor:'pointer', transition:'background 0.15s, color 0.15s',
                      color:'#111111'
                    }}
                    className="touch-base"
                    onMouseEnter={e => {
                      e.currentTarget.style.background = '#111111';
                      e.currentTarget.style.color = '#FFFFFF';
                      const svg = e.currentTarget.querySelector('svg');
                      if (svg) svg.style.color='#FFFFFF';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#111111';
                      const svg = e.currentTarget.querySelector('svg');
                      if (svg) svg.style.color='#111111';
                    }}
                  >
                    <Icon style={{ width:18, height:18 }} />
                  </button>
                ))}
              </div>

              <div style={{ textAlign:'center' }}>
                <div className="t-label" style={{ color:'#111111', marginBottom: 5 }}>
                  Drop files / folders or click to upload
                </div>
                <span className="t-mono" style={{ color:'#AAAAAA' }}>
                  PDF · Images · CSV · JSON · TXT
                </span>
              </div>

              {/* Divider */}
              <div style={{
                display:'flex', alignItems:'center', gap: 16,
                width:'100%', maxWidth: 400
              }}>
                <div className="rule-light" />
                <span className="t-label" style={{
                  color:'#CCCCCC', whiteSpace:'nowrap', fontSize:'0.58rem'
                }}>
                  or paste text
                </span>
                <div className="rule-light" />
              </div>

              {/* Textarea */}
              <textarea
                value={text}
                onChange={(e) => { setText(e.target.value); setFiles([]); }}
                placeholder="Paste logs, code, or raw data here..."
                style={{
                  width:'100%', maxWidth:440, height:70,
                  border:'1px solid #DDDDDD', borderRadius:0,
                  padding:'11px 15px',
                  fontFamily:'DM Mono, monospace', fontSize: isMobile ? '16px' : '0.78rem',
                  background:'#FAFAFA', color:'#111111',
                  resize:'none', outline:'none',
                  transition:'border-color 0.15s'
                }}
                onFocus={e => e.currentTarget.style.borderColor = '#111111'}
                onBlur={e => e.currentTarget.style.borderColor = '#DDDDDD'}
              />
            </div>
          )}
        </div>
      </div>

      {/* Submit */}
      <div style={{
        marginTop: isMobile ? 16 : 20, display:'flex',
        alignItems:'center', gap: 18,
        width: '100%'
      }}>
        <button
          onClick={handleSubmit}
          disabled={files.length === 0 && !text.trim()}
          className="b-btn-fill"
          style={{ 
            fontSize:'0.82rem',
            width: isMobile ? '100%' : 'auto',
            justifyContent: 'center'
          }}
        >
          Run Analysis
          <ArrowRight size={14} />
        </button>
        {!isMobile && (
          <span className="t-label" style={{ color:'#CCCCCC', fontSize:'0.58rem' }}>
            4-stage agentic pipeline · Cross-references supported
          </span>
        )}
      </div>

      {/* Keep hidden inputs exactly as-is */}
      <input type="file" multiple className="hidden" ref={fileInputRef}
        onChange={handleFileChange} accept="image/*,.pdf,.txt,.csv,.json,.md" />
      <input type="file" multiple {...{ webkitdirectory: "true", directory: "" } as any} className="hidden" ref={folderInputRef}
        onChange={handleFileChange} />
      <input type="file" accept="image/*" capture="environment"
        className="hidden" ref={cameraInputRef} onChange={handleFileChange} />
    </div>
  );
}
