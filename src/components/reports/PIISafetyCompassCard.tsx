import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/button';
import { Shield, Lock, AlertTriangle, CheckCircle, Info, Gauge } from 'lucide-react';
import { Redaction } from './dossier';

interface PIIBreakdown {
  category: string;
  advice: string;
  riskLevel?: string;
  examples?: string[];
}

interface PIISafetyCompassData {
  reportTitle: string;
  awarenessScore: "Low Risk" | "Medium Risk" | "High Risk";
  summary: string;
  detailedBreakdown: PIIBreakdown[];
  overallSecurityPosture?: string;
  recommendedActions?: string[];
  disclaimer: string;
}

interface PIISafetyCompassCardProps {
  data: PIISafetyCompassData;
  onNavigate?: (direction: 'prev' | 'next') => void;
  showNavigation?: boolean;
}

export const PIISafetyCompassCard: React.FC<PIISafetyCompassCardProps> = ({ 
  data, 
  onNavigate, 
  showNavigation = false 
}) => {
  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'low risk': return { bg: 'from-highlight to-highlight', text: 'text-ink', pill: 'text-ink', border: 'border-border' };
      case 'medium risk': return { bg: 'from-primary to-oxblood-hover', text: 'text-primary', pill: 'text-primary-foreground', border: 'border-primary' };
      case 'high risk': return { bg: 'from-primary to-oxblood-hover', text: 'text-primary', pill: 'text-primary-foreground', border: 'border-primary' };
      default: return { bg: 'from-inset to-inset', text: 'text-foreground', pill: 'text-foreground', border: 'border-border' };
    }
  };

  const riskColors = getRiskColor(data.awarenessScore);
  const riskPercentage = data.awarenessScore === 'Low Risk' ? 25 : data.awarenessScore === 'Medium Risk' ? 60 : 85;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      transition={{ duration: 0.8 }}
      className="min-h-screen bg-gradient-to-br from-paper via-surface to-paper p-4 sm:p-8 relative"
    >
      {/* Navigation Controls */}
      {showNavigation && onNavigate && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('prev')}
            className="absolute top-8 left-8 z-50 bg-inset/80 hover:bg-inset/80 text-muted-foreground border border-border"
          >
            ← Previous
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('next')}
            className="absolute top-8 right-8 z-50 bg-inset/80 hover:bg-inset/80 text-muted-foreground border border-border"
          >
            Next →
          </Button>
        </>
      )}

      {/* Grid Background */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <motion.div 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-center mb-12"
        >
          <div className="mb-4 flex flex-col items-center gap-2">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">Sensitive Holdings</p>
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h1 className="font-display text-3xl text-foreground tracking-wide text-balance sm:text-4xl">
              {data.reportTitle}
            </h1>
            <p className="font-mono text-xs tracking-wide text-muted-foreground">PII Safety Compass</p>
          </div>
          <div className="w-32 h-1 bg-gradient-to-r from-primary to-oxblood-hover mx-auto rounded-full" />
        </motion.div>

        {/* Main Gauge */}
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="text-center mb-12"
        >
          <div className="relative inline-block">
            {/* Gauge Background */}
            <div className="w-64 h-64 rounded-full border-8 border-border relative overflow-hidden">
              {/* Gauge Fill */}
              <motion.div
                initial={{ rotate: -90, scale: 0 }}
                animate={{ rotate: -90 + (riskPercentage / 100) * 180, scale: 1 }}
                transition={{ delay: 0.8, duration: 1.5, ease: "easeOut" }}
                className={`absolute inset-2 rounded-full bg-gradient-to-r ${riskColors.bg} opacity-80`}
                style={{
                  clipPath: `polygon(50% 50%, 50% 0%, ${50 + (riskPercentage / 100) * 50}% 0%, 100% 100%, 0% 100%)`
                }}
              />
              
              {/* Gauge Center */}
              <div className="absolute inset-8 rounded-full bg-inset border-4 border-border flex items-center justify-center">
                <div className="text-center">
                  <Gauge className={`h-8 w-8 mx-auto mb-2 ${riskColors.text}`} />
                  <div className={`text-lg font-bold ${riskColors.text}`}>
                    {data.awarenessScore}
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Level Indicator */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className={`mt-6 inline-block rounded-sm bg-gradient-to-r px-6 py-3 text-lg font-bold ${riskColors.bg} ${riskColors.pill} border-2 ${riskColors.border}`}
            >
              {data.awarenessScore}
            </motion.div>
          </div>
        </motion.div>

        {/* Summary */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-inset/50 backdrop-blur-sm border border-border rounded p-8 mb-8 shadow-xl"
        >
          <h2 className="text-2xl font-semibold text-primary mb-6 flex items-center">
            <Info className="h-6 w-6 mr-3" />
            SECURITY ASSESSMENT SUMMARY
          </h2>
          <p className="text-foreground text-lg leading-relaxed">
            {data.summary}
          </p>
        </motion.div>

        {/* Detailed Breakdown */}
        {data.detailedBreakdown && data.detailedBreakdown.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mb-8"
          >
            <h2 className="text-2xl font-semibold text-primary mb-6 flex items-center">
              <Lock className="h-6 w-6 mr-3" />
              DETAILED ANALYSIS
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {data.detailedBreakdown.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1 + index * 0.2 }}
                  className="bg-inset/50 backdrop-blur-sm border border-border rounded p-6 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">{item.category}</h3>
                    {item.riskLevel && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        item.riskLevel.toLowerCase().includes('high') ? 'bg-primary text-foreground' :
                        item.riskLevel.toLowerCase().includes('medium') ? 'bg-inset text-foreground' :
                        'bg-inset text-foreground'
                      }`}>
                        {item.riskLevel}
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-4">
                    {item.advice}
                  </p>
                  {item.examples && item.examples.length > 0 && (
                    <div>
                      <h4 className="text-foreground font-medium mb-2 text-sm">Examples to watch for:</h4>
                      <div className="flex flex-wrap gap-2">
                        {item.examples.map((example) => (
                          <Redaction key={example} text={example} />
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Overall Security Posture */}
        {data.overallSecurityPosture && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 }}
            className="bg-inset/50 backdrop-blur-sm border border-border rounded p-8 mb-8 shadow-xl"
          >
            <h2 className="text-2xl font-semibold text-primary mb-6 flex items-center">
              <CheckCircle className="h-6 w-6 mr-3" />
              OVERALL SECURITY POSTURE
            </h2>
            <p className="text-foreground text-lg leading-relaxed">
              {data.overallSecurityPosture}
            </p>
          </motion.div>
        )}

        {/* Recommended Actions */}
        {data.recommendedActions && data.recommendedActions.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4 }}
            className="bg-inset/50 backdrop-blur-sm border border-border rounded p-8 mb-8 shadow-xl"
          >
            <h2 className="text-2xl font-semibold text-primary mb-6 flex items-center">
              <AlertTriangle className="h-6 w-6 mr-3" />
              RECOMMENDED ACTIONS
            </h2>
            <div className="space-y-4">
              {data.recommendedActions.map((action, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.6 + index * 0.1 }}
                  className="flex items-start bg-inset p-4 rounded-lg border border-border"
                >
                  <div className="w-6 h-6 bg-primary text-foreground rounded-full flex items-center justify-center text-sm font-bold mr-4 mt-0.5 flex-shrink-0">
                    {index + 1}
                  </div>
                  <p className="text-foreground text-sm leading-relaxed">{action}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8 }}
          className="text-center"
        >
          {data.disclaimer ? <p className="text-primary text-sm">
            {data.disclaimer}
          </p> : null}
        </motion.div>
      </div>
    </motion.div>
  );
};