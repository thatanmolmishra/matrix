import { useState, useEffect } from 'react';
import { clients as clientsApi, analytics as api } from '../services/api';
import { useClient } from '../contexts/ClientContext';
import { Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { FileBarChart, Download, TrendingUp, Eye, Users, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

export default function Reports() {
  const [clients, setClients] = useState([]);
  const { selectedClientId } = useClient();
  const [selectedClient, setSelectedClient] = useState(selectedClientId || '');
  const [insights, setInsights] = useState(null);
  const [perfData, setPerfData] = useState([]);
  const [generating, setGenerating] = useState(false);

  useEffect(()=>{clientsApi.getAll().then(r=>setClients(r.data))},[]);
  useEffect(()=>{
    if(selectedClientId && !selectedClient) setSelectedClient(selectedClientId);
  },[selectedClientId]);

  useEffect(()=>{
    if(!selectedClient)return;
    api.getInsights(selectedClient).then(r=>setInsights(r.data));
    api.getPerformance(selectedClient).then(r=>setPerfData(r.data));
  },[selectedClient]);

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const client = clients.find(c => String(c.id) === String(selectedClient));
      const doc = new jsPDF();
      
      // Professional Light Theme PDF
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, 210, 297, 'F');
      
      // Top Header Block (LinkedIn Blue)
      doc.setFillColor(10, 102, 194);
      doc.rect(0, 0, 210, 45, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(28);
      doc.setFont('helvetica', 'bold');
      doc.text('MATRIX', 20, 25);
      
      doc.setFontSize(14);
      doc.setFont('helvetica', 'normal');
      doc.text('Intelligence Report', 20, 34);

      doc.setFontSize(10);
      doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy')}`, 155, 25);
      
      // Client Detail
      doc.setTextColor(25, 25, 25);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(client?.name || 'Unknown Client', 20, 65);
      
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.5);
      doc.line(20, 70, 190, 70);
      
      // Metrics Overview
      let y = 85;
      const metrics = [
        ['Current Audience', insights?.currentFollowers?.toLocaleString() || '0'],
        ['Expansion (Growth)', `${insights?.followerGrowth >= 0 ? '+' : ''}${insights?.followerGrowth || 0} (${insights?.growthPercent || 0}%)`],
        ['Average Engagement', `${insights?.avgEngagement || 0}%`],
        ['Total Broadcasts', `${insights?.totalPosts || 0}`],
      ];
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(10, 102, 194);
      doc.text('Performance Overview', 20, y);
      y += 10;
      
      // Draw Metrics Grid
      let xOffset = 20;
      metrics.forEach(([label, value], i) => {
        doc.setFillColor(248, 249, 250);
        doc.roundedRect(xOffset, y, 80, 22, 3, 3, 'F');
        doc.setTextColor(102, 102, 102);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(label, xOffset + 5, y + 8);
        doc.setTextColor(25, 25, 25);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(value, xOffset + 5, y + 17);
        
        xOffset += 85;
        if (i % 2 !== 0) { xOffset = 20; y += 26; }
      });
      
      y += 10;
      
      // Tag Performance
      if (insights?.tagInsights?.length > 0) {
        doc.setTextColor(10, 102, 194);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Key Content Drivers', 20, y);
        y += 10;
        
        doc.setFontSize(10);
        insights.tagInsights.forEach(t => {
          doc.setFillColor(243, 244, 246);
          doc.rect(20, y - 5, 170, 10, 'F');
          
          doc.setTextColor(25, 25, 25);
          doc.setFont('helvetica', 'bold');
          doc.text(t.name, 25, y+1);
          
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(102, 102, 102);
          doc.text(`Frequency: ${t.count} acts`, 80, y+1);
          
          doc.setTextColor(5, 118, 66); // green
          doc.setFont('helvetica', 'bold');
          doc.text(`Engagement: ${t.avgEngagement}%`, 140, y+1);
          y += 12;
        });
      }
      
      y += 10;
      
      // Table
      if (perfData.length > 0) {
        if (y > 230) { doc.addPage(); y = 30; } // pagination guard
        
        doc.setTextColor(10, 102, 194);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Chronological Telemetry', 20, y);
        y += 10;
        
        doc.setFillColor(10, 102, 194);
        doc.rect(20, y - 6, 170, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('Timeline', 25, y+1); 
        doc.text('Impressions', 80, y+1); 
        doc.text('Unique Reached', 120, y+1); 
        doc.text('Net Followers', 160, y+1);
        y += 8;
        
        perfData.slice(-12).forEach((p, index) => {
          if (index % 2 === 0) {
            doc.setFillColor(250, 250, 250);
            doc.rect(20, y - 6, 170, 10, 'F');
          }
          doc.setTextColor(50, 50, 50);
          doc.setFont('helvetica', 'normal');
          doc.text(`${format(new Date(p.date_from), 'MMM d')} - ${format(new Date(p.date_to), 'MMM d')}`, 25, y+1);
          
          doc.setFont('helvetica', 'bold');
          doc.text((p.impressions || 0).toLocaleString(), 80, y+1);
          doc.text((p.members_reached || 0).toLocaleString(), 120, y+1);
          doc.setTextColor(5, 118, 66);
          doc.text((p.followers || 0).toLocaleString(), 160, y+1);
          y += 10;
        });
      }
      
      // Footer
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setTextColor(150, 150, 150);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Matrix Platform © 2026 — Confidential Intelligence Report', 20, 285);
        doc.text(`Page ${i} of ${totalPages}`, 180, 285);
      }
      
      doc.save(`${client?.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'Report'}_Q_Report_${format(new Date(), 'yyyyMMdd')}.pdf`);
      setGenerating(false);
    } catch (err) { 
      toast.error('PDF Error: ' + err.message);
      console.error(err); 
      setGenerating(false); 
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-2xl font-bold text-text-primary">Reports</h2>
        <div className="flex items-center gap-3">
          <select value={selectedClient} onChange={e=>setSelectedClient(e.target.value)} className="input-field w-56"><option value="">Select a client</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {selectedClient && insights && <button onClick={generatePDF} disabled={generating} className="btn-primary flex items-center gap-2"><Download className="w-4 h-4"/>{generating?'Generating...':'Download PDF'}</button>}
        </div>
      </div>
      
      {!selectedClient ? (
        <div className="card p-16 text-center"><FileBarChart className="w-16 h-16 text-text-disabled mx-auto mb-4"/><p className="text-text-secondary text-lg">Select a client to generate a report</p></div>
      ) : insights ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[{l:'Followers',v:insights.currentFollowers,icon:Users,c:'text-linkedin-500',bg:'bg-linkedin-50'},
              {l:'Growth',v:`${insights.growthPercent}%`,icon:TrendingUp,c:'text-emerald-600',bg:'bg-emerald-50'},
              {l:'Engagement',v:`${insights.avgEngagement}%`,icon:Eye,c:'text-orange-500',bg:'bg-orange-50'},
              {l:'Posts',v:insights.totalPosts,icon:FileText,c:'text-purple-500',bg:'bg-purple-50'}].map((s,i)=>(
              <div key={i} className="card p-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${s.bg}`}>
                  <s.icon className={`w-5 h-5 ${s.c}`}/>
                </div>
                <p className="text-2xl font-bold text-text-primary">{s.v}</p>
                <p className="text-sm text-text-secondary font-medium">{s.l}</p>
              </div>
            ))}
          </div>
          
          {perfData.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-5"><h3 className="section-title mb-4">Impressions</h3><div className="h-56"><Line data={{labels:perfData.map(p=>format(new Date(p.date_to),'MMM d')),datasets:[{data:perfData.map(p=>p.impressions),borderColor:'#0a66c2',backgroundColor:'rgba(10,102,194,0.1)',fill:true,tension:0.4}]}} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{color:'rgba(0,0,0,0.04)'},ticks:{color:'#666666',font:{size:11}}},y:{grid:{color:'rgba(0,0,0,0.04)'},ticks:{color:'#666666',font:{size:11}}}}}}/></div></div>
              <div className="card p-5"><h3 className="section-title mb-4">Followers</h3><div className="h-56"><Bar data={{labels:perfData.map(p=>format(new Date(p.date_to),'MMM d')),datasets:[{data:perfData.map(p=>p.followers),backgroundColor:'rgba(10,102,194,0.15)',borderColor:'#0a66c2',borderWidth:1,borderRadius:6}]}} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{color:'rgba(0,0,0,0.04)'},ticks:{color:'#666666',font:{size:11}}},y:{grid:{color:'rgba(0,0,0,0.04)'},ticks:{color:'#666666',font:{size:11}}}}}}/></div></div>
            </div>
          )}
          
          {insights.tagInsights?.length > 0 && (
            <div className="card p-5"><h3 className="section-title mb-4">Tag Performance</h3><div className="space-y-3">{insights.tagInsights.map(t=>(
              <div key={t.name} className="flex items-center gap-4">
                <div className="w-3 h-3 rounded-full shrink-0" style={{backgroundColor:t.color}}/>
                <span className="text-sm font-medium text-text-primary w-32">{t.name}</span>
                <div className="flex-1 bg-surface-100 rounded-full h-2.5 overflow-hidden"><div className="h-full transition-all" style={{width:`${Math.min(parseFloat(t.avgEngagement)*10,100)}%`,backgroundColor:t.color}}/></div>
                <span className="text-sm text-linkedin-500 font-bold w-16 text-right">{t.avgEngagement}%</span>
              </div>
            ))}</div></div>
          )}
        </div>
      ) : <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-linkedin-500 border-t-transparent rounded-full animate-spin"/></div>}
    </div>
  );
}
