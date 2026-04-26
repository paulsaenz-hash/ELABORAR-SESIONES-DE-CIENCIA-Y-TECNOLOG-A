/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Beaker, 
  BookOpen, 
  CheckCircle2, 
  ClipboardCheck, 
  Globe, 
  Info, 
  Layers, 
  Loader2, 
  PlusCircle, 
  Sparkles, 
  Trash2,
  Cpu,
  X,
  FileDown,
  CloudUpload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { SCIENCE_COMPETENCIES, TRANSVERSAL_VALUES } from './types';

// Declare google global for GIS
declare const google: any;

// Initialize Gemini API
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string) || '';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

export default function App() {
  const [selectedCompetency, setSelectedCompetency] = useState<string | null>(null);
  const [selectedCapabilities, setSelectedCapabilities] = useState<string[]>([]);
  const [thematicField, setThematicField] = useState('');
  const [reaLinks, setReaLinks] = useState(['']);
  const [transversalValue, setTransversalValue] = useState(TRANSVERSAL_VALUES[0]);
  const [experimentalActivities, setExperimentalActivities] = useState('');
  const [formativeEvaluation, setFormativeEvaluation] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');
  const [clarifyingQuestions, setClarifyingQuestions] = useState<string | null>(null);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSession, setGeneratedSession] = useState<string | null>(null);
  const [studentWorksheet, setStudentWorksheet] = useState<string | null>(null);
  const [evalInstrument, setEvalInstrument] = useState<string | null>(null);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const currentCompetency = SCIENCE_COMPETENCIES.find(c => c.id === selectedCompetency);

  const toggleCapability = (id: string) => {
    setSelectedCapabilities(prev => 
      prev.includes(id) ? prev.filter(capId => capId !== id) : [...prev, id]
    );
  };

  const handleAddRea = () => setReaLinks([...reaLinks, '']);
  const handleReaChange = (index: number, value: string) => {
    const updated = [...reaLinks];
    updated[index] = value;
    setReaLinks(updated);
  };
  const handleRemoveRea = (index: number) => setReaLinks(reaLinks.filter((_, i) => i !== index));

  const generateSession = async () => {
    if (!selectedCompetency || !thematicField || !sessionTitle) {
      alert("Por favor, complete el título, la competencia y el campo temático.");
      return;
    }

    setIsGenerating(true);
    try {
      const selectedCapNames = currentCompetency?.capabilities
        .filter(cap => selectedCapabilities.includes(cap.id))
        .map(cap => cap.name)
        .join(", ");

      const prompt = `
        Eres un Especialista en Educación con especialización en Gestión de TICs del MINEDU Perú.
        Elabora los siguientes 3 productos educativos para 2do Grado de Secundaria (13-14 años):
        
        1. SESIÓN DE APRENDIZAJE DETALLADA.
        2. FICHA PARA EL ESTUDIANTE (con un marco teórico breve, actividades y retos).
        3. INSTRUMENTO DE EVALUACIÓN (basado en evidencias, detallado por criterios).

        Datos de la sesión:
        Título: ${sessionTitle}
        Competencia: ${currentCompetency?.name}
        Capacidades: ${selectedCapNames}
        Campo Temático: ${thematicField}
        Recursos Digitales (REA): ${reaLinks.join(", ")}
        Actividades Experimentales Propuestas: ${experimentalActivities}
        Evaluación Formativa Ref: ${formativeEvaluation}
        Enfoque Transversal: ${transversalValue}

        Requisitos de la respuesta:
        - Utiliza un tono profesional alineado al CNEB.
        - Separa claramente cada sección con marcadores específicos:
          "[SESION_START]", "[SESION_END]",
          "[FICHA_START]", "[FICHA_END]",
          "[EVAL_START]", "[EVAL_END]",
          "[PREGUNTAS_START]", "[PREGUNTAS_END]".
        - Integra explícitamente los recursos digitales.
        - El marco teórico en la ficha del estudiante debe ser conciso pero potente.
        - El instrumento de evaluación debe ser una rúbrica o lista de cotejo detallada.
      `;

      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const fullText = response.text || "";
      
      const extract = (start: string, end: string) => {
        const s = fullText.indexOf(start);
        const e = fullText.indexOf(end);
        if (s !== -1 && e !== -1) {
          return fullText.substring(s + start.length, e).trim();
        }
        return null;
      };

      setGeneratedSession(extract("[SESION_START]", "[SESION_END]") || fullText);
      setStudentWorksheet(extract("[FICHA_START]", "[FICHA_END]"));
      setEvalInstrument(extract("[EVAL_START]", "[EVAL_END]"));
      setClarifyingQuestions(extract("[PREGUNTAS_START]", "[PREGUNTAS_END]"));

    } catch (error) {
      console.error(error);
      alert("Error al conectar con la IA. Revise su conexión.");
    } finally {
      setIsGenerating(false);
    }
  };

  const getDriveAccessToken = (): Promise<string> => {
    return new Promise((resolve, reject) => {
      try {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: (response: any) => {
            if (response.access_token) {
              setAccessToken(response.access_token);
              resolve(response.access_token);
            } else {
              reject(new Error('Auth failed'));
            }
          },
        });
        client.requestAccessToken();
      } catch (e) {
        reject(e);
      }
    });
  };

  const uploadToDrive = async () => {
    if (!generatedSession) return;
    if (!CLIENT_ID) {
      alert("ID de Cliente de Google no configurado en .env");
      return;
    }

    setIsUploading(true);
    try {
      let token = accessToken;
      if (!token) {
        token = await getDriveAccessToken();
      }

      const content = `
SESIÓN DE APRENDIZAJE: ${sessionTitle}
============================================================
${generatedSession}

${studentWorksheet ? `\n\nFICHA DEL ESTUDIANTE\n====================\n${studentWorksheet}` : ''}
${evalInstrument ? `\n\nINSTRUMENTO DE EVALUACIÓN\n=========================\n${evalInstrument}` : ''}
      `;

      const metadata = {
        name: `Sesión CyT - ${sessionTitle}.txt`,
        mimeType: 'text/plain',
      };

      const formData = new FormData();
      formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      formData.append('file', new Blob([content], { type: 'text/plain' }));

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.ok) {
        alert("¡Sesión subida a Google Drive con éxito!");
      } else {
        throw new Error("Fallo al subir a Drive");
      }
    } catch (error) {
      console.error(error);
      alert("Error al subir a Google Drive. Asegúrese de que el CLIENT_ID sea válido.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans p-4 md:p-6 flex flex-col gap-6">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row justify-between items-center bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-slate-200 gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl ring-4 ring-indigo-50">CT</div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Gestor de Sesiones C&T</h1>
            <p className="text-[10px] md:text-xs text-slate-500 uppercase tracking-widest font-semibold">MINEDU PERÚ • Especialista en Gestión de TICs</p>
          </div>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <div className="hidden sm:flex flex-col justify-center bg-indigo-50 px-4 py-2 rounded-lg border border-indigo-100">
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-tight">Grado Académico</span>
            <span className="text-sm font-bold text-slate-900">2do Secundaria (13-14 años)</span>
          </div>
          {generatedSession && (
            <div className="flex gap-2 w-full md:w-auto">
              <button 
                onClick={() => window.print()}
                className="flex-1 md:flex-none bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-semibold hover:bg-slate-200 transition-all text-sm flex items-center gap-2"
              >
                <FileDown size={16} /> Imprimir
              </button>
              <button 
                onClick={uploadToDrive}
                disabled={isUploading}
                className="flex-1 md:flex-none bg-emerald-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 text-sm flex items-center gap-2 disabled:opacity-50"
              >
                {isUploading ? <Loader2 size={16} className="animate-spin" /> : <CloudUpload size={16} />}
                Google Drive
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-grow items-start">
        {/* Left Panels: Core Configuration */}
        <div className="md:col-span-3 flex flex-col gap-6 h-full">
          {/* Competencias Brief */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-xs font-bold text-slate-400 uppercase mb-4 tracking-tighter flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">01</span>
              Competencias del Área
            </h2>
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[10px] font-medium text-blue-800 leading-tight">
                Indaga mediante métodos científicos para construir conocimientos.
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-[10px] font-medium text-emerald-800 leading-tight">
                Explica el mundo físico basándose en conocimientos.
              </div>
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-[10px] font-medium text-amber-800 leading-tight">
                Diseña y construye soluciones tecnológicas.
              </div>
            </div>
          </div>

          {/* Valores Transversales */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-xs font-bold text-slate-400 uppercase mb-4 tracking-tighter flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">02</span>
              Enfoque Transversal
            </h2>
            <div className="relative">
              <select 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs appearance-none font-medium text-slate-700 outline-none focus:ring-1 focus:ring-indigo-500"
                value={transversalValue}
                onChange={(e) => setTransversalValue(e.target.value)}
              >
                {TRANSVERSAL_VALUES.map(val => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>
            <p className="mt-3 text-[10px] text-slate-400 leading-relaxed italic">
              Este enfoque orienta el trabajo pedagógico y las interacciones en el aula.
            </p>
          </div>

          <div className="hidden md:flex bg-slate-900 p-5 rounded-2xl shadow-xl flex-col items-center justify-center text-center gap-2 mt-auto">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-indigo-400">
              <Cpu size={20} />
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">MINEDU DIGITAL 2026</p>
          </div>
        </div>

        {/* Central Panel: Detailed Planning */}
        <main className="md:col-span-4 flex flex-col gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-xs font-bold text-slate-400 uppercase mb-6 tracking-tighter flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">03</span>
              Configuración de la Sesión
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-2 uppercase tracking-wide">Título de la Sesión</label>
              <div className="relative group">
                <input 
                  type="text" 
                  placeholder="Ej: La estructura de la célula..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 pr-10 text-sm focus:bg-white focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                />
                {sessionTitle && (
                  <button 
                    onClick={() => setSessionTitle('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors p-1"
                    title="Limpiar campo"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-2 uppercase tracking-wide">Seleccionar Competencia Dominante</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:bg-white outline-none"
                  value={selectedCompetency || ''}
                  onChange={(e) => {
                    setSelectedCompetency(e.target.value);
                    setSelectedCapabilities([]);
                  }}
                >
                  <option value="" disabled>Seleccione una competencia...</option>
                  {SCIENCE_COMPETENCIES.map(comp => (
                    <option key={comp.id} value={comp.id}>{comp.name}</option>
                  ))}
                </select>
                
                <AnimatePresence>
                  {selectedCompetency && currentCompetency && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-3 grid grid-cols-1 gap-2"
                    >
                      {currentCompetency.capabilities.map(cap => (
                        <div 
                          key={cap.id}
                          onClick={() => toggleCapability(cap.id)}
                          className={`flex items-center gap-3 p-2 border rounded-lg cursor-pointer transition-all ${
                            selectedCapabilities.includes(cap.id)
                              ? 'bg-indigo-50 border-indigo-200'
                              : 'bg-white border-slate-100'
                          }`}
                        >
                          <div className={`w-2 h-2 rounded-full ${selectedCapabilities.includes(cap.id) ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                          <span className="text-[10px] font-semibold text-slate-700">{cap.name}</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-2 uppercase tracking-wide">Campo Temático</label>
                <div className="relative group">
                  <textarea 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 pr-10 text-sm h-24 resize-none focus:bg-white outline-none transition-all"
                    placeholder="Ej: La estructura de la célula procariota y eucariota..."
                    value={thematicField}
                    onChange={(e) => setThematicField(e.target.value)}
                  />
                  {thematicField && (
                    <button 
                      onClick={() => setThematicField('')}
                      className="absolute right-3 top-3 text-slate-400 hover:text-red-500 transition-colors p-1"
                      title="Limpiar campo"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-2 uppercase tracking-wide">Metodología / Actividad Experimental</label>
                <div className="relative group">
                  <textarea 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 pr-10 text-sm h-24 resize-none focus:bg-white outline-none transition-all"
                    placeholder="Describir metodología de laboratorio o prototipo..."
                    value={experimentalActivities}
                    onChange={(e) => setExperimentalActivities(e.target.value)}
                  />
                  {experimentalActivities && (
                    <button 
                      onClick={() => setExperimentalActivities('')}
                      className="absolute right-3 top-3 text-slate-400 hover:text-red-500 transition-colors p-1"
                      title="Limpiar campo"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Right Panel: Resources & Results */}
        <section className="md:col-span-5 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Resources Card */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-tighter">04. REA & Digital</h2>
                <button onClick={handleAddRea} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
                  <PlusCircle size={16} className="text-indigo-600" />
                </button>
              </div>
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                {reaLinks.map((link, idx) => (
                  <div key={idx} className="group p-3 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors relative">
                    <input 
                      type="text"
                      className="w-full bg-transparent text-[10px] font-bold outline-none placeholder:text-slate-300"
                      placeholder="URL del recurso..."
                      value={link}
                      onChange={(e) => handleReaChange(idx, e.target.value)}
                    />
                    <div className="flex justify-between items-center mt-1">
                      <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-tighter">TIC</span>
                      {reaLinks.length > 1 && (
                        <button onClick={() => handleRemoveRea(idx)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Evaluation Card (Dark Theme from Sleek) */}
            <div className="bg-slate-900 p-5 rounded-2xl shadow-xl flex flex-col h-full">
              <h2 className="text-xs font-bold text-slate-500 uppercase mb-4 tracking-tighter">05. Evaluación Formativa</h2>
              <div className="space-y-4 flex-grow">
                <div>
                  <label className="text-[9px] text-slate-400 uppercase font-bold tracking-widest block mb-2">Evidencia / Instrumento</label>
                  <div className="relative group">
                    <textarea 
                      className="w-full bg-slate-800 border border-slate-700 text-slate-300 rounded-lg p-2 pr-8 text-xs h-24 resize-none outline-none focus:border-indigo-500 transition-all"
                      placeholder="Evidencia y criterios de evaluación..."
                      value={formativeEvaluation}
                      onChange={(e) => setFormativeEvaluation(e.target.value)}
                    />
                    {formativeEvaluation && (
                      <button 
                        onClick={() => setFormativeEvaluation('')}
                        className="absolute right-2 top-2 text-slate-500 hover:text-white transition-colors p-1"
                        title="Limpiar campo"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-800">
                <button 
                  onClick={generateSession}
                  disabled={isGenerating}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  GENERAR PLAN COMPLETO
                </button>
              </div>
            </div>

            {/* Precision Questions Card */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 mt-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase mb-4 tracking-tighter flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">06</span>
                Preguntas de Precisión
              </h2>
              {generatedSession ? (
                <div className="space-y-3">
                  <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl">
                    <p className="text-[10px] font-bold text-indigo-700 uppercase mb-2">Recomendaciones:</p>
                    <div className="space-y-2">
                      {clarifyingQuestions ? clarifyingQuestions.split('\n').filter(q => q.trim()).map((q, idx) => (
                        <div key={idx} className="flex gap-2 text-[11px] text-slate-700 bg-white p-2 rounded-lg border border-indigo-50 shadow-sm leading-tight">
                          <CheckCircle2 size={12} className="text-indigo-600 shrink-0 mt-0.5" />
                          <span>{q.replace(/^[*-]\s*/, '')}</span>
                        </div>
                      )) : (
                        <p className="text-[11px] text-slate-500 italic">No se generaron precisiones adicionales.</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center border-2 border-dashed border-slate-100 rounded-xl text-[10px] text-slate-400 font-medium uppercase tracking-wide">
                  Se generarán al procesar la sesión
                </div>
              )}
            </div>
          </div>

          {/* Result Card (The output) */}
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col flex-grow min-h-[500px]">
            <div className="bg-[#1e293b] px-6 py-1 flex items-center justify-between border-b-2 border-indigo-600">
              <div className="flex items-center gap-3 text-white h-12">
                <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center">
                  <BookOpen size={16} />
                </div>
                <h3 className="font-bold text-xs tracking-widest uppercase">Vista Previa</h3>
              </div>
              {generatedSession && (
                <div className="flex gap-1 text-[9px] font-bold uppercase tracking-tighter">
                  <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded">Sesión</span>
                  {studentWorksheet && <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">Ficha</span>}
                  {evalInstrument && <span className="bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">Instrumento</span>}
                </div>
              )}
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 custom-scrollbar mt-4 mx-4 mb-4 border border-slate-100 rounded-xl">
              {generatedSession ? (
                <div className="pedagogical-content animate-in fade-in slide-in-from-bottom-4 duration-700 space-y-12">
                  {/* Sesión de Aprendizaje */}
                  <div className="prose prose-slate prose-sm max-w-none">
                    <h1 className="text-xl font-black text-indigo-900 border-b-2 border-indigo-600 pb-2 mb-6 uppercase tracking-tight">I. Sesión de Aprendizaje</h1>
                    {generatedSession.split('\n').map((line, i) => {
                      if (!line.trim()) return <br key={i} />;
                      if (line.startsWith('#')) {
                        const content = line.replace(/^#+\s/, '');
                        return <h3 key={i} className="text-sm font-black text-indigo-800 border-b border-indigo-100 pb-1 mb-3 mt-6 uppercase tracking-tight">{content}</h3>;
                      }
                      if (line.startsWith('**')) return <p key={i} className="font-bold text-slate-800 mb-1 mt-3 inline-block border-l-2 border-indigo-500 pl-2 text-xs">{line.replace(/\*\*/g, '')}</p>;
                      if (line.startsWith('-')) return <li key={i} className="ml-4 text-slate-600 list-disc my-1 text-[12px]">{line.replace(/^-/, '').trim()}</li>;
                      return <p key={i} className="text-slate-600 mb-2 leading-relaxed text-[12px]">{line}</p>;
                    })}
                  </div>

                  {/* Ficha Estudiante */}
                  {studentWorksheet && (
                    <div className="prose prose-emerald prose-sm max-w-none pt-8 border-t-4 border-emerald-600">
                      <h1 className="text-xl font-black text-emerald-900 border-b-2 border-emerald-600 pb-2 mb-6 uppercase tracking-tight">II. Ficha para el Estudiante</h1>
                      {studentWorksheet.split('\n').map((line, i) => {
                        if (!line.trim()) return <br key={i} />;
                        if (line.startsWith('#')) {
                          return <h3 key={i} className="text-sm font-black text-emerald-800 border-b border-emerald-100 pb-1 mb-3 mt-6 uppercase tracking-tight">{line.replace(/^#+\s/, '')}</h3>;
                        }
                        return <p key={i} className="text-slate-600 mb-2 leading-relaxed text-[12px]">{line}</p>;
                      })}
                    </div>
                  )}

                  {/* Instrumento Eval */}
                  {evalInstrument && (
                    <div className="prose prose-amber prose-sm max-w-none pt-8 border-t-4 border-amber-600">
                      <h1 className="text-xl font-black text-amber-900 border-b-2 border-amber-600 pb-2 mb-6 uppercase tracking-tight">III. Instrumento de Evaluación</h1>
                      {evalInstrument.split('\n').map((line, i) => {
                        if (!line.trim()) return <br key={i} />;
                        if (line.startsWith('#')) {
                          return <h3 key={i} className="text-sm font-black text-amber-800 border-b border-amber-100 pb-1 mb-3 mt-6 uppercase tracking-tight">{line.replace(/^#+\s/, '')}</h3>;
                        }
                        return <p key={i} className="text-slate-600 mb-2 leading-relaxed text-[12px]">{line}</p>;
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-12">
                  <div className="w-16 h-16 bg-white border border-slate-200 rounded-3xl flex items-center justify-center shadow-inner mb-4">
                    <ClipboardCheck size={32} className="text-slate-200" />
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest max-w-[200px]">Pulse "Generar Plan Completo" para visualizar los productos pedagógicos</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        @media print {
          header, aside, main, .md\\:col-span-3, .md\\:col-span-4, .bg-slate-900, button { display: none !important; }
          .md\\:col-span-5 { grid-column: span 12 / span 12 !important; }
          .grid { display: block !important; }
          .rounded-2xl { border-radius: 0 !important; border: none !important; box-shadow: none !important; }
          body { background: white !important; }
          .min-h-screen { padding: 0 !important; }
        }
      `}</style>
    </div>
  );
}

