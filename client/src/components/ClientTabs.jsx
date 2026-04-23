import { useClient } from '../contexts/ClientContext';
import { Building2 } from 'lucide-react';

export default function ClientTabs() {
  const { clientList, selectedClientId, setSelectedClientId } = useClient();

  return (
    <div className="bg-white border-b border-black/[0.08] px-2 sm:px-4 flex items-center overflow-x-auto hide-scrollbar sticky top-[41px] z-20 shadow-sm">
      <div className="flex gap-1 sm:gap-1.5 py-1.5 w-max">
        <button
          onClick={() => setSelectedClientId('')}
          className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap ${
            !selectedClientId 
              ? 'bg-linkedin-500 text-white shadow-sm' 
              : 'bg-surface-100 text-text-secondary hover:bg-surface-200'
          }`}
        >
          <Building2 className="w-3 h-3" />
          All
        </button>
        
        {clientList.map(c => {
          const isActive = selectedClientId === c.id;
          const colorCode = c.color || '#0A66C2';
          return (
            <button
              key={c.id}
              onClick={() => setSelectedClientId(c.id)}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap border ${
                isActive ? 'shadow-sm' : 'hover:bg-surface-100'
              }`}
              style={{
                backgroundColor: isActive ? colorCode : 'transparent',
                color: isActive ? '#fff' : colorCode,
                borderColor: isActive ? 'transparent' : colorCode + '40'
              }}
            >
              <div 
                className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold bg-white/20 shrink-0"
                style={{ color: isActive ? '#fff' : colorCode }}
              >
                {c.name[0]?.toUpperCase()}
              </div>
              <span className="hidden sm:inline">{c.name}</span>
              <span className="sm:hidden">{c.name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
