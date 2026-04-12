import React, { useState } from 'react';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { FileText, Image as ImageIcon, Video, Search, ArrowRight, Download, Share2, FileJson, Table } from 'lucide-react';
import { EnrichedEntity } from '../services/gemini';
import * as XLSX from 'xlsx';
interface DashboardProps {
  summary: string;
  entities: EnrichedEntity[];
  data?: any;
  onReset?: () => void;
  isMobile?: boolean;
}

export function Dashboard({ summary, entities, data, onReset, isMobile }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'details' | 'raw'>('overview');

  // Helper to get icon based on file type
  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <ImageIcon size={20} />;
    if (type.startsWith('video/')) return <Video size={20} />;
    return <FileText size={20} />;
  };

  const fileType = data?.fileType || 'text/plain';
  const fileName = data?.fileName || 'Text Input';
  const fileSize = data?.fileSize;

  const handleExportJSON = () => {
    const exportData = {
      source: {
        fileName: data?.fileName,
        fileType: data?.fileType,
        fileSize: data?.fileSize
      },
      summary,
      entities,
      references: data?.grounding || []
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis_${data?.fileName || 'export'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const summaryData = [
      ["Source File", data?.fileName || "Unknown"],
      ["File Type", data?.fileType || "Unknown"],
      ["Summary", summary || ""]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Overview");

    if (entities && entities.length > 0) {
      const entityRows = entities.map(e => ({
        Entity: e.name,
        Value: e.value,
        Description: e.description,
        Importance: e.importance || "normal",
        Context: e.context || ""
      }));
      const wsEntities = XLSX.utils.json_to_sheet(entityRows);
      XLSX.utils.book_append_sheet(wb, wsEntities, "Entities");
    }

    if (data?.grounding && data.grounding.length > 0) {
      const refRows = data.grounding.map((r: any) => ({
        Title: r.title,
        URL: r.url
      }));
      const wsRefs = XLSX.utils.json_to_sheet(refRows);
      XLSX.utils.book_append_sheet(wb, wsRefs, "References");
    }

    XLSX.writeFile(wb, `analysis_${data?.fileName || 'export'}.xlsx`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>

      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingRight: 16, flexWrap: 'wrap', gap: 12 }}>
        <h2 className="t-display" style={{ fontSize: isMobile ? '1.5rem' : '1.8rem', color: '#111', margin: 0 }}>
          Analysis Results
        </h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleExportJSON} className="b-btn" style={{ padding: '6px 12px', fontSize: '0.65rem' }}>
            <FileJson size={14} /> JSON
          </button>
          <button onClick={handleExportExcel} className="b-btn-fill" style={{ padding: '6px 12px', fontSize: '0.65rem' }}>
            <Table size={14} /> EXCEL
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="hide-scrollbar" style={{ 
        display: 'flex', gap: 16, borderBottom: '1px solid #EEE', 
        marginBottom: 16, paddingRight: 16, overflowX: 'auto', 
        whiteSpace: 'nowrap', WebkitOverflowScrolling: 'touch' 
      }}>
          {(['overview', 'details', 'raw'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '0 0 6px 0',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                outline: 'none',
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                fontSize: '0.75rem',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: activeTab === tab ? '#111' : '#AAA',
                borderBottom: activeTab === tab ? '2px solid #111' : '2px solid transparent',
                transition: 'all 0.2s ease'
              }}
            >
              {tab}
            </button>
          ))}
      </div>

      {/* CONTENT AREA */}
      <div style={{ flex: 1, overflowY: 'auto', paddingRight: 16, paddingBottom: 24 }} className="custom-scrollbar">

        {activeTab === 'overview' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>

            {/* Source Info Card */}
            <div style={{
              background: '#F9F9F9', border: '1px solid #EEE',
              padding: 12, marginBottom: 20, display: 'flex', gap: 12, alignItems: 'center',
              minWidth: 0
            }}>
              <div style={{
                width: 36, height: 36, background: '#FFF', border: '1px solid #DDD', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111'
              }}>
                {getFileIcon(fileType)}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="t-mono" style={{ color: '#888', marginBottom: 2, fontSize: '0.55rem' }}>SOURCE</div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.85rem', color: '#111',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                }} title={fileName}>
                  {fileName}
                </div>
                <div className="t-mono" style={{ color: '#AAA', marginTop: 2, fontSize: '0.55rem' }}>
                  {fileSize ? `${(fileSize / 1024).toFixed(1)} KB` : 'N/A'} • {fileType}
                </div>
              </div>
            </div>

            {/* Main Summary */}
            <div style={{ marginBottom: 24 }}>
              <h3 className="t-display" style={{ fontSize: '1rem', marginBottom: 8 }}>Summary</h3>
              <div className="markdown-body" style={{ fontSize: '0.75rem', lineHeight: 1.4 }}>
                <ReactMarkdown>{summary || "No summary available."}</ReactMarkdown>
              </div>
            </div>

            {/* Key Entities */}
            {entities && entities.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h3 className="t-display" style={{ fontSize: '1rem', marginBottom: 8 }}>Key Entities</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {entities.map((entity, i) => (
                    <div key={i} style={{
                      background: '#FFF', border: '1px solid #EEE', padding: 10, width: '100%', maxWidth: 280
                    }}>
                      <div className="t-mono" style={{ color: '#888', marginBottom: 2, fontSize: '0.6rem' }}>{entity.name}</div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.85rem', color: '#111', marginBottom: 4 }}>
                        {entity.value}
                      </div>
                      <div className="t-body" style={{ fontSize: '0.7rem', color: '#555', lineHeight: 1.4 }}>
                        {entity.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Grounding Links */}
            {data?.grounding && data.grounding.length > 0 && (
              <div>
                <h3 className="t-display" style={{ fontSize: '1rem', marginBottom: 8 }}>References</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {data.grounding.map((link: any, i: number) => (
                    <a
                      key={i}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: 8, border: '1px solid #EEE', textDecoration: 'none',
                        color: '#111', transition: 'background 0.2s', fontSize: '0.75rem'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#F9F9F9'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <Search size={14} color="#888" />
                      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}>{link.title || link.url}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

          </motion.div>
        )}

        {activeTab === 'details' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="markdown-body" style={{ fontSize: '0.75rem', lineHeight: 1.4 }}>
              <ReactMarkdown>{data?.fullText || summary || "No detailed analysis available."}</ReactMarkdown>
            </div>
          </motion.div>
        )}

        {activeTab === 'raw' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <pre style={{
              background: '#111', color: '#00FF41', padding: 12,
              fontFamily: 'DM Mono, monospace', fontSize: '0.65rem',
              overflowX: 'auto', lineHeight: 1.4, wordBreak: 'break-word', whiteSpace: 'pre-wrap'
            }}>
              {JSON.stringify({ summary, entities, data }, null, 2)}
            </pre>
          </motion.div>
        )}

      </div>
    </div>
  );
}
