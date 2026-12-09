import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { SafetyDoc } from '../types';
import { 
  ShieldAlert, AlertTriangle, ShieldCheck, Flame, 
  Droplet, Eye, CheckCircle2, ChevronRight, BookOpen 
} from 'lucide-react';

export const SafetyPage: React.FC = () => {
  const [docs, setDocs] = useState<SafetyDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSafety() {
      try {
        const res = await api.getSafetyDocs();
        setDocs(res);
      } catch (err) {
        console.error('Failed to load safety documents', err);
      } finally {
        setLoading(false);
      }
    }
    loadSafety();
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold mb-2">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-700" />
          <span>Central Pollution Control Board Compliance</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          E-Waste Handling & Hazardous Material Safety
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
          Standard Operating Procedures (SOPs) to protect informal scrap aggregators and waste-pickers from occupational health hazards.
        </p>
      </div>

      {/* Strict Legal Prohibitions Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-rose-900 to-red-900 text-white shadow-md space-y-3">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-amber-400" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300">
            Strict Legal Prohibitions Under Indian E-Waste Rules 2022
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-rose-100 leading-relaxed">
          <div className="p-3 rounded-xl bg-white/10 border border-white/10">
            <strong className="text-white block mb-1">🚫 Zero Open Cable Burning:</strong>
            Burning insulation to recover copper releases toxic polychlorinated dibenzo-p-dioxins (PCDDs) and lead fumes. violators face criminal prosecution under the Environment Protection Act.
          </div>
          <div className="p-3 rounded-xl bg-white/10 border border-white/10">
            <strong className="text-white block mb-1">🚫 No Open-Pit Acid Leaching:</strong>
            Boiling PCBs in nitric acid (aqua regia) in backyard operations contaminates city groundwater with cyanide and heavy metals. Handover only to certified hydrometallurgy units.
          </div>
        </div>
      </div>

      {/* Safety Documents Cards */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading safety protocols...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {docs.map((doc) => {
            const hazardColor = 
              doc.hazard_level === 'critical' ? 'bg-rose-100 text-rose-900 border-rose-300' :
              doc.hazard_level === 'high' ? 'bg-orange-100 text-orange-900 border-orange-300' :
              'bg-amber-100 text-amber-900 border-amber-300';

            return (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${hazardColor}`}>
                      {doc.hazard_level} Hazard
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Category: {doc.material_category}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {doc.title}
                  </h3>

                  <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed font-sans bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {doc.content}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Source: {doc.source}</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
