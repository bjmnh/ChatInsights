import React, { useState } from 'react';
import { sentenceCase } from '../../lib/insights/hydratePremium';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { EvidenceChips } from './reportPolish';
import { CARD_HEADINGS } from '../../lib/insights/cardCopy';

interface TopConversation {
  conversationId: string;
  title?: string;
  justification: string;
  significance?: string;
  insights?: string[];
  sources?: string[];
}

interface Top5ConversationsCardProps {
  data: TopConversation[];
  onNavigate?: (direction: 'prev' | 'next') => void;
  showNavigation?: boolean;
}

export const Top5ConversationsCard: React.FC<Top5ConversationsCardProps> = ({ 
  data, 
  onNavigate, 
  showNavigation = false 
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % data.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + data.length) % data.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
      className="min-h-screen bg-paper relative overflow-hidden"
    >
      {/* Card Navigation Controls */}
      {showNavigation && onNavigate && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('prev')}
            className="absolute top-8 left-8 z-50 bg-inset hover:bg-inset text-primary border border-border"
          >
            ← Previous Card
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('next')}
            className="absolute top-8 right-8 z-50 bg-inset hover:bg-inset text-primary border border-border"
          >
            Next Card →
          </Button>
        </>
      )}

      {/* Elegant Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            radial-gradient(circle at 25% 25%, gold 0%, transparent 50%),
            radial-gradient(circle at 75% 75%, gold 0%, transparent 50%)
          `,
          backgroundSize: '400px 400px'
        }} />
      </div>

      {/* Slide Navigation */}
      <div className="absolute top-1/2 left-8 transform -translate-y-1/2 z-20">
        <Button
          variant="ghost"
          size="sm"
          onClick={prevSlide}
          aria-label="Previous conversation"
          className="text-foreground hover:text-primary bg-transparent hover:bg-surface focus-visible:ring-2 focus-visible:ring-ring"
          disabled={currentSlide === 0}
        >
          <ChevronLeft className="h-6 w-6" />
        </Button>
      </div>
      
      <div className="absolute top-1/2 right-8 transform -translate-y-1/2 z-20">
        <Button
          variant="ghost"
          size="sm"
          onClick={nextSlide}
          aria-label="Next conversation"
          className="text-foreground hover:text-primary bg-transparent hover:bg-surface focus-visible:ring-2 focus-visible:ring-ring"
          disabled={currentSlide === data.length - 1}
        >
          <ChevronRight className="h-6 w-6" />
        </Button>
      </div>

      {/* Slide Indicators */}
      <div className="absolute top-8 left-1/2 transform -translate-x-1/2 z-20 flex space-x-2">
        {data.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            aria-label={`Conversation ${index + 1}`}
            className={`h-3 w-3 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              index === currentSlide ? 'bg-highlight' : 'bg-inset'
            }`}
          />
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-20 text-center">
        <p className="mb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-foreground">{CARD_HEADINGS.top5.kicker}</p>
        <h1 className="font-display text-2xl text-foreground mb-1">
          {CARD_HEADINGS.top5.title}
        </h1>
        <div className="w-24 h-px bg-highlight mx-auto" />
      </div>

      {/* Slides */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="flex min-h-[70vh] items-start justify-center p-8 pt-28"
        >
          <div className="max-w-4xl mx-auto text-center">
            {/* Large Number */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="absolute top-1/4 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-9xl font-bold text-primary/20 pointer-events-none"
            >
              {currentSlide + 1}
            </motion.div>

            {/* Star Icon */}
            <motion.div
              initial={{ rotate: -180, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mb-6"
            >
              <Star className="h-12 w-12 text-primary mx-auto fill-current" />
            </motion.div>

            {/* Conversation Title */}
            <motion.h2
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="font-display text-3xl sm:text-5xl md:text-6xl text-foreground mb-8 leading-tight text-balance break-words"
            >
              {data[currentSlide]?.title ? sentenceCase(data[currentSlide].title) : `Conversation ${currentSlide + 1}`}
            </motion.h2>

            {/* Curator's Note */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="max-w-2xl mx-auto"
            >
              <div className="text-primary text-sm font-medium mb-4 tracking-wider uppercase">
                Why this chat stood out
              </div>
              <p className="text-foreground/90 text-lg leading-relaxed font-light">
                {data[currentSlide]?.justification ? sentenceCase(data[currentSlide].justification) : ''}
              </p>
              {data[currentSlide]?.significance && !/model read this chat|not model-read/i.test(data[currentSlide].significance) && (
                <p className="text-muted-foreground text-sm mt-4">
                  {data[currentSlide].significance}
                </p>
              )}
              {data[currentSlide]?.sources && data[currentSlide].sources!.length > 0 && (
                <div className="mt-4 flex justify-center">
                  <EvidenceChips labels={data[currentSlide].sources} />
                </div>
              )}
            </motion.div>

            {/* Insights */}
            {data[currentSlide]?.insights && data[currentSlide].insights!.length > 0 && (
              <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.8 }}
                className="mt-8"
              >
                <div className="text-primary text-sm font-medium mb-4 tracking-wider uppercase">
                  Local score
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  {data[currentSlide].insights!.map((insight, index) => (
                    <motion.span
                      key={index}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 1 + index * 0.1 }}
                      className="rounded-full border border-border bg-highlight px-4 py-2 text-sm text-ink"
                    >
                      {insight}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            )}

          </div>
        </motion.div>
      </AnimatePresence>

      {/* Progress Bar */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 w-64 h-1 bg-hairline rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${((currentSlide + 1) / data.length) * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Slide Counter */}
      <div className="absolute bottom-16 left-1/2 transform -translate-x-1/2 text-foreground/60 text-sm">
        {currentSlide + 1} of {data.length}
      </div>
    </motion.div>
  );
};