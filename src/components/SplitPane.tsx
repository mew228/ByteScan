import React, { useState, useRef, useEffect } from 'react';

interface SplitPaneProps {
  left: React.ReactNode;
  right: React.ReactNode;
  initialLeftWidth?: number; // percentage
}

export function SplitPane({ left, right, initialLeftWidth = 65 }: SplitPaneProps) {
  const [leftWidth, setLeftWidth] = useState(initialLeftWidth);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;
      const containerRect = containerRef.current.getBoundingClientRect();
      const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
      
      // Constrain between 20% and 80%
      if (newLeftWidth >= 20 && newLeftWidth <= 80) {
        setLeftWidth(newLeftWidth);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging]);

  return (
    <div ref={containerRef} style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div style={{ width: `${leftWidth}%`, height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {left}
      </div>
      
      <div 
        onMouseDown={() => setIsDragging(true)}
        style={{ 
          width: '8px', 
          cursor: 'col-resize', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          background: 'transparent',
          position: 'relative',
          zIndex: 10
        }}
      >
        <div 
          style={{ 
            width: '2px', 
            height: '100%', 
            background: isDragging ? '#111111' : '#EEEEEE', 
            transition: 'background 0.2s' 
          }} 
          onMouseEnter={(e) => { if (!isDragging) e.currentTarget.style.background = '#111111'; }}
          onMouseLeave={(e) => { if (!isDragging) e.currentTarget.style.background = '#EEEEEE'; }}
        />
      </div>
      
      <div style={{ width: `calc(${100 - leftWidth}% - 8px)`, height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column', borderLeft: '1px solid #EEEEEE' }}>
        {right}
      </div>
    </div>
  );
}
