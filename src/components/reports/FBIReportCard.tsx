import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/button';
import { Brain, Shield, AlertTriangle, FileText } from 'lucide-react';
import { EvidenceChips } from './reportPolish';
import { RevealSecret, RiskBadge } from './RevealSecret';
import { CARD_HEADINGS } from '../../lib/insights/cardCopy';

interface FBIReportData {
  reportTitle: string;
  subjectCodename: {
    name: string;
    justification: string;
    operationalSignificance?: string;
  };
  subjectProfileSummary: string;
  psychologicalProfile?: string;
  dominantInterests: string[];
  communicationModalities: string[];
  emotionalToneAndEngagement: string;
  informationSharingTendencies: string;
  piiExamples: Array<{
    pii: string;
    context: string;
    category: string;
    riskLevel?: string;
    conversationContext?: string;
  }>;
  overallInteractionStyle: string;
  behavioralPatterns?: string[];
  potentialVulnerabilities?: string[];
  operationalAssessment?: string;
  disclaimer: string;
}

interface FBIReportCardProps {
  data: FBIReportData;
  caseNo?: string;
  filedAt?: string;
  onNavigate?: (direction: 'prev' | 'next') => void;
  showNavigation?: boolean;
}

export const FBIReportCard: React.FC<FBIReportCardProps> = ({ 
  data,
  caseNo,
  filedAt,
  onNavigate, 
  showNavigation = false 
}) => {
  const filed = filedAt ? new Date(filedAt) : null;
  const filedLabel = filed && !Number.isNaN(filed.getTime())
    ? filed.toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })
    : 'Undated';
  const documentId = caseNo || 'CASEFILE';

  return (
    <motion.div 
      initial={{ opacity: 0, rotateY: -90 }}
      animate={{ opacity: 1, rotateY: 0 }}
      exit={{ opacity: 0, rotateY: 90 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="min-h-screen relative overflow-hidden bg-paper"
    >
      {/* Navigation Controls */}
      {showNavigation && onNavigate && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('prev')}
            className="absolute top-8 left-8 z-50 bg-surface hover:bg-inset text-muted-foreground border border-border/50 font-mono text-xs"
          >
            ← PREV
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('next')}
            className="absolute top-8 right-8 z-50 bg-surface hover:bg-inset text-muted-foreground border border-border/50 font-mono text-xs"
          >
            NEXT →
          </Button>
        </>
      )}

      {/* Subtle Watermark */}
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none opacity-[0.02] z-0">
        <Brain className="h-[800px] w-[800px] text-ink" />
      </div>

      {/* Textured Paper Overlay */}
      <div 
        className="absolute inset-0 opacity-30 mix-blend-multiply"
        style={{
          backgroundImage: `
            radial-gradient(circle at 1px 1px, rgba(139, 69, 19, 0.15) 1px, transparent 0),
            linear-gradient(45deg, transparent 40%, rgba(160, 82, 45, 0.05) 50%, transparent 60%)
          `,
          backgroundSize: '20px 20px, 100px 100px'
        }}
      />

      {/* Main Document Container */}
      <div className="max-w-5xl mx-auto p-4 sm:p-8 relative z-10">
        {/* Manila Folder Tab */}
        <div className="relative mb-4">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="absolute -top-8 left-12 bg-gradient-to-b from-inset to-inset px-8 py-3 rounded-t-lg border-2 border-border border-b-0 shadow-lg"
            style={{
              background: 'linear-gradient(to bottom, #f3e5ab 0%, #e6d690 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 2px 4px rgba(0,0,0,0.2)'
            }}
          >
            <span className="font-mono text-sm font-bold text-ink tracking-wider">
              Behavioral Profile
            </span>
          </motion.div>
        </div>

        {/* Main Document */}
        <motion.div 
          initial={{ y: 50, opacity: 0, rotateX: -15 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="relative bg-gradient-to-b from-surface to-surface shadow-2xl border-4 border-border overflow-hidden"
          style={{
            background: `
              linear-gradient(to bottom, #fefcf3 0%, #fdf8e7 100%),
              radial-gradient(circle at 20% 20%, rgba(139, 69, 19, 0.02) 0%, transparent 50%)
            `,
            boxShadow: `
              0 20px 40px rgba(0,0,0,0.3),
              inset 0 1px 0 rgba(255,255,255,0.5),
              inset 0 -1px 0 rgba(139, 69, 19, 0.1)
            `
          }}
        >
          <div className="relative z-10 p-6 pt-10 sm:p-12">
            {/* Header */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="text-center mb-10 border-b-4 border-border pb-8"
            >
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-primary">{CARD_HEADINGS.fbi.kicker}</p>
              <h1 className="mb-2 font-display text-3xl text-ink sm:text-4xl text-balance">
                {CARD_HEADINGS.fbi.title}
              </h1>
              <p className="font-mono text-xs tracking-wide text-ink">Digital Behavioral Analysis</p>
              <div className="mt-2 font-mono text-xs text-muted-foreground tracking-widest">
                Report No. {documentId} · {filedLabel}
              </div>
            </motion.div>

            {/* Subject Codename - The Centerpiece */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="mb-12 text-center"
            >
              <div className="inline-block rounded-sm border border-border bg-surface px-8 py-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">Subject</p>
                <p className="mt-2 font-display text-4xl text-foreground sm:text-5xl">{data.subjectCodename.name}</p>
              </div>
              
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 2 }}
                className="mt-6 max-w-2xl mx-auto"
              >
                <p className="font-mono text-sm text-ink italic leading-relaxed bg-highlight/50 p-4 border-l-4 border-border">
                  <strong>Why this name:</strong> "{data.subjectCodename.justification}"
                </p>
                {data.subjectCodename.operationalSignificance && (
                  <p className="font-mono text-xs text-muted-foreground mt-3 bg-surface p-3 border border-border">
                    <strong>From the chats:</strong> {data.subjectCodename.operationalSignificance}
                  </p>
                )}
              </motion.div>
            </motion.div>

            {/* Profile Summary */}
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.6 }}
              className="mb-10"
            >
              <h2 
                className="font-mono text-xl font-bold text-ink mb-6 border-b-2 border-primary pb-3 flex items-center"
                style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
              >
                <FileText className="h-5 w-5 mr-3" />
                SUBJECT PROFILE SUMMARY
              </h2>
              <div 
                className="pull-quote bg-surface p-6"
                style={{
                  fontFamily: 'Courier Prime, Courier New, monospace',
                  background: `
                    linear-gradient(to right, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%),
                    repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(139, 69, 19, 0.03) 25px)
                  `
                }}
              >
                {data.subjectProfileSummary}
              </div>
            </motion.div>

            {/* Psychological Profile */}
            {data.psychologicalProfile && (
              <motion.div 
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.8 }}
                className="mb-10"
              >
                <h2 
                  className="font-mono text-xl font-bold text-ink mb-6 border-b-2 border-primary pb-3 flex items-center"
                  style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
                >
                  <Brain className="h-5 w-5 mr-3" />
                  PSYCHOLOGICAL ASSESSMENT
                </h2>
                <div 
                  className="pull-quote bg-surface p-6"
                  style={{
                    fontFamily: 'Courier Prime, Courier New, monospace',
                    background: `
                      linear-gradient(to right, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%),
                      repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(139, 69, 19, 0.03) 25px)
                    `
                  }}
                >
                  {data.psychologicalProfile}
                </div>
              </motion.div>
            )}

            {/* Dominant Interests */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 2 }}
              className="mb-10"
            >
              <h2 
                className="font-mono text-xl font-bold text-ink mb-6 border-b-2 border-primary pb-3"
                style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
              >
                PRIMARY AREAS OF INTEREST
              </h2>
              {data.dominantInterests.length === 0 && (
                <p className="font-mono text-sm text-ink">Nothing specific turned up in the chats that were read.</p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.dominantInterests.map((interest, index) => (
                  <motion.div 
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 2.2 + index * 0.1 }}
                    className="bg-primary px-4 py-3 font-mono text-sm text-ink border-2 border-border shadow-sm"
                    style={{
                      fontFamily: 'Courier Prime, Courier New, monospace',
                      background: 'linear-gradient(to right, rgba(251, 191, 36, 0.2) 0%, rgba(245, 158, 11, 0.1) 100%)'
                    }}
                  >
                    <span className="font-bold">•</span> {interest}
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* PII Examples with Enhanced Redaction */}
            {data.piiExamples && data.piiExamples.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 2.4 }}
                className="mb-10"
              >
                <h2 
                  className="font-mono text-xl font-bold text-ink mb-6 border-b-2 border-primary pb-3 flex items-center"
                  style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
                >
                  <Shield className="h-5 w-5 mr-3" />
                  INFORMATION DISCLOSURE PATTERNS
                  <AlertTriangle className="h-4 w-4 ml-2 text-primary" />
                </h2>
                <div className="space-y-4">
                  {data.piiExamples.slice(0, 5).map((pii, index) => (
                    <motion.div 
                      key={index}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 2.6 + index * 0.2 }}
                      className="bg-primary p-5 border-2 border-border shadow-sm"
                      style={{
                        background: `
                          linear-gradient(to right, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%),
                          repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(139, 69, 19, 0.02) 3px)
                        `
                      }}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span 
                          className="font-mono text-xs font-black text-primary bg-highlight/70 px-3 py-1 border border-primary/40"
                          style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
                        >
                          {pii.category}
                        </span>
                      </div>
                      
                      <div className="font-mono text-sm mb-3">
                        <RevealSecret value={pii.pii} label={pii.category.toLowerCase()} />
                      </div>
                      
                      <div className="font-mono text-xs text-muted-foreground mb-2">
                        <strong>Context:</strong> {pii.context}
                      </div>
                      
                      {pii.conversationContext && (
                        <div className="font-mono text-xs text-ink mb-2">
                          <strong>From</strong>
                          <EvidenceChips labels={pii.conversationContext.split(/\s*(?:,|·)\s*/).map((label) => label.trim()).filter((label) => label && !/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(label))} />
                        </div>
                      )}
                      
                      {pii.riskLevel && (
                        <div className="font-mono text-xs">
                          <RiskBadge level={pii.riskLevel} />
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Behavioral Patterns */}
            {data.behavioralPatterns && data.behavioralPatterns.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 2.8 }}
                className="mb-10"
              >
                <h2 
                  className="font-mono text-xl font-bold text-ink mb-6 border-b-2 border-primary pb-3"
                  style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
                >
                  PATTERNS
                </h2>
                <div className="space-y-3">
                  {data.behavioralPatterns.map((pattern, index) => (
                    <motion.div 
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 3 + index * 0.1 }}
                      className="bg-primary p-4 border-l-8 border-border shadow-sm"
                      style={{
                        background: `
                          linear-gradient(to right, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%),
                          repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(139, 69, 19, 0.02) 25px)
                        `
                      }}
                    >
                      <span 
                        className="font-mono text-sm text-ink"
                        style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
                      >
                        <span className="font-bold text-ink">•</span> {pattern}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Operational Assessment */}
            {data.operationalAssessment && (
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 3.2 }}
                className="mb-10"
              >
                <h2 
                  className="font-mono text-xl font-bold text-ink mb-6 border-b-2 border-primary pb-3"
                  style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
                >
                  OVERALL READ
                </h2>
                <div 
                  className="pull-quote bg-surface p-6"
                  style={{
                    fontFamily: 'Courier Prime, Courier New, monospace',
                    background: `
                      linear-gradient(to right, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%),
                      repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(139, 69, 19, 0.03) 25px)
                    `
                  }}
                >
                  {data.operationalAssessment}
                </div>
              </motion.div>
            )}

            {/* Footer */}
            {data.disclaimer ? <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 3.4 }}
              className="mt-16 pt-8 border-t-4 border-border"
            >
              <div 
                className="text-center font-mono text-xs text-muted-foreground leading-relaxed bg-surface p-4 border border-border"
                style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
              >
                <div className="mb-2 font-bold tracking-wider">Note</div>
                {data.disclaimer}
              </div>
              <div 
                className="text-center font-mono text-xs text-muted-foreground mt-4"
                style={{ fontFamily: 'Courier Prime, Courier New, monospace' }}
              >
                Filed {filedLabel}
              </div>
            </motion.div> : null}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};