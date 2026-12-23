import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  ArrowLeft, 
  BarChart3,
  Loader2,
  AlertTriangle,
  Brain,
  FileText,
  Users,
  Tv,
  Eye,
  Shield,
  Globe,
  ArrowRight,
  MessageSquare,
  Calendar,
  Hash,
  TrendingUp,
  Clock,
  Target
} from 'lucide-react';
import { motion } from 'framer-motion';
import { samplePremiumReportData } from '../lib/sampleReportData';
import { FileService, type Report } from '../services/fileService';
import { ReportCardDeck } from '../components/reports/ReportCardDeck';
import { toast } from 'sonner';
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface PremiumOverviewData {
  fbiReport?: { subjectCodename?: { name?: string } };
  linguisticFingerprint?: unknown;
  topInterestingConversations?: unknown;
  realityTVPersona?: unknown;
  unfilteredMirror?: unknown;
  piiSafetyCompass?: unknown;
  digitalDoppelganger?: unknown;
}

interface BasicReportData {
  totalConversations?: number;
  totalMessages?: number;
  userMessagesCount?: number;
  averageUserMessageLength?: number;
  userVocabularySizeEstimate?: number;
  conversationDaysSpan?: number | null;
  mostUsedUserWords?: Array<{ word: string; count: number }>;
  mostActiveHour?: string | null;
  mostActiveDay?: string | null;
  activityByHourOfDay?: Array<{ hour: string; messageCount: number }>;
  activityByDayOfWeek?: Array<{ day: string; messageCount: number }>;
  averageWordsPerUserSentence?: number;
  questionMarksUsedByUser?: number;
  exclamationMarksUsedByUser?: number;
  userToAiMessageRatio?: number;
}

const ReportPage: React.FC = () => {
  const { fileId, reportType } = useParams<{ fileId: string; reportType: 'basic' | 'premium' }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCardDeck, setShowCardDeck] = useState(false);
  const [selectedCardIndex, setSelectedCardIndex] = useState(0);
  const [isSampleReport, setIsSampleReport] = useState(false);

  useEffect(() => {
    if (fileId === 'sample' && reportType === 'premium') {
      setIsSampleReport(true);
      setReport({
        id: 'sample',
        user_id: 'sample',
        file_id: 'sample',
        report_type: 'premium',
        report_data: location.state?.isSample ? location.state.sampleReport : samplePremiumReportData,
        generated_at: new Date().toISOString()
      });
      if (typeof location.state?.cardIndex === 'number') {
        setSelectedCardIndex(location.state.cardIndex);
        setShowCardDeck(true);
      }
      setLoading(false);
      return;
    }

    if (authLoading) return;
    if (!user || !fileId || !reportType) {
      navigate('/dashboard');
      return;
    }

    fetchReport();
    // fetchReport is recreated each render; the params above already cover when it should run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, fileId, reportType, navigate, location.state]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const reports = await FileService.getFileReports(fileId!);
      const targetReport = reports.find(r => r.report_type === reportType);
      
      if (!targetReport) {
        setError(reportType === 'premium' ? 'Premium cards have not been generated yet.' : 'Basic report not found');
        return;
      }

      setReport(targetReport);
    } catch (error) {
      console.error('Error fetching report:', error);
      setError('Failed to load report');
      toast.error('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (showCardDeck) {
      setShowCardDeck(false);
    } else if (isSampleReport) {
      navigate('/');
    } else {
      navigate('/dashboard');
    }
  };

  const handleCardSelect = (cardIndex: number) => {
    setSelectedCardIndex(cardIndex);
    setShowCardDeck(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-lg text-muted-foreground">Loading your insights...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={handleBack}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isSampleReport ? 'Back to Home' : 'Back to Dashboard'}
        </Button>
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (reportType === 'basic') {
    return <BasicReportView report={report.report_data as BasicReportData} onBack={handleBack} isSample={isSampleReport} />;
  }

  if (showCardDeck) {
    return (
      <ReportCardDeck 
        reportData={report.report_data as React.ComponentProps<typeof ReportCardDeck>['reportData']} 
        onBack={handleBack}
        initialCardIndex={selectedCardIndex}
      />
    );
  }

  return <PremiumReportOverview reportData={report.report_data as PremiumOverviewData} onBack={handleBack} onCardSelect={handleCardSelect} isSample={isSampleReport} />;
};

// Premium Report Overview Component
const PremiumReportOverview: React.FC<{ 
  reportData: PremiumOverviewData; 
  onBack: () => void; 
  onCardSelect: (index: number) => void;
  isSample?: boolean;
}> = ({ reportData, onBack, onCardSelect, isSample = false }) => {
  
  const availableInsights = [
    {
      id: 'fbi',
      title: 'Digital Behavioral Analysis',
      description: 'A comprehensive behavioral profile with psychological insights and operational assessment.',
      icon: Brain,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-border',
      available: !!reportData.fbiReport,
      codename: reportData.fbiReport?.subjectCodename?.name
    },
    {
      id: 'linguistic',
      title: 'Linguistic Fingerprint',
      description: 'Advanced analysis of your language patterns, vocabulary, and communication style.',
      icon: FileText,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-primary',
      available: !!reportData.linguisticFingerprint
    },
    {
      id: 'top5',
      title: 'Most Fascinating Conversations',
      description: 'Your 5 most intellectually unique and engaging conversation topics.',
      icon: Users,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-border',
      available: !!reportData.topInterestingConversations
    },
    {
      id: 'reality',
      title: 'Reality TV Persona',
      description: 'Your personality archetype and how you\'d appear on reality television.',
      icon: Tv,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-border',
      available: !!reportData.realityTVPersona
    },
    {
      id: 'mirror',
      title: 'The Unfiltered Mirror',
      description: 'A profound, unvarnished observation about your inner patterns and motivations.',
      icon: Eye,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-border',
      available: !!reportData.unfilteredMirror
    },
    {
      id: 'pii',
      title: 'PII Safety Compass',
      description: 'Analysis of your information sharing patterns and privacy security recommendations.',
      icon: Shield,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-border',
      available: !!reportData.piiSafetyCompass
    },
    {
      id: 'doppelganger',
      title: 'Digital Doppelgänger',
      description: 'Your hypothetical social media profile based on your communication patterns.',
      icon: Globe,
      gradient: 'from-paper via-surface to-paper',
      iconBg: 'bg-inset',
      textColor: 'text-foreground',
      borderColor: 'border-border',
      hoverBorder: 'hover:border-border',
      available: !!reportData.digitalDoppelganger
    }
  ].filter(insight => insight.available);

  return (
    <div className="min-h-screen bg-gradient-to-br from-paper via-surface to-paper">
      <div className="container mx-auto px-4 py-8">
        <Button 
          variant="secondary"
          onClick={onBack}
          className="mb-8"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isSample ? 'Back to Home' : 'Back to Dashboard'}
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-display text-5xl text-foreground md:text-7xl">
            {isSample ? 'Sample cards' : 'Your cards'}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            {isSample 
              ? 'Explore this sample analysis to see the depth of insights available with premium reports'
              : 'Explore deep AI-powered analysis of your conversation patterns and digital personality'
            }
          </p>
          <div className="w-32 h-1 bg-gradient-to-r from-primary to-oxblood-hover mx-auto mt-6 rounded-full" />
        </motion.div>

        {availableInsights.length === 0 ? (
          <div className="text-center py-16">
            <AlertTriangle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">No Insights Available</h2>
            <p className="text-muted-foreground">No premium insights were generated for this analysis.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {availableInsights.map((insight, index) => (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.6 }}
                whileHover={{ scale: 1.02, y: -8 }}
                className="group cursor-pointer"
                onClick={() => onCardSelect(index)}
              >
                <Card className={`h-full bg-gradient-to-br from-surface to-card border ${insight.borderColor} ${insight.hoverBorder} transition-all duration-300 backdrop-blur-sm hover:shadow-2xl hover:shadow-none`}>
                  <CardHeader className="pb-4">
                    <div className={`w-20 h-20 rounded ${insight.iconBg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                      <insight.icon className={`h-10 w-10 ${insight.textColor}`} />
                    </div>
                    <CardTitle className="text-foreground text-2xl mb-4">
                      {insight.title}
                    </CardTitle>
                    {insight.codename && (
                      <div className="mb-4">
                        <Badge variant="outline" className="bg-highlight/70 text-primary border-border">
                          Codename: {insight.codename}
                        </Badge>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-base leading-relaxed mb-6">
                      {insight.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm font-medium text-primary group-hover:scale-105 transition-transform duration-300">
                        Explore Insight
                      </div>
                      <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-1 transition-all duration-300" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {availableInsights.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="text-center mt-12"
          >
            <p className="text-muted-foreground text-sm">
              Click on any insight card to explore it in detail. Use the navigation arrows to move between insights.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// Enhanced Basic Report View
const BasicReportView: React.FC<{ report: BasicReportData; onBack: () => void; isSample?: boolean }> = ({ report, onBack, isSample = false }) => {
  const stats = [
    {
      icon: MessageSquare,
      label: 'Total Conversations',
      value: report.totalConversations,
      color: 'from-surface to-surface',
      iconBg: 'bg-inset',
      iconColor: 'text-primary'
    },
    {
      icon: BarChart3,
      label: 'Total Messages',
      value: report.totalMessages,
      color: 'from-surface to-surface',
      iconBg: 'bg-inset',
      iconColor: 'text-primary'
    },
    {
      icon: Users,
      label: 'Your Messages',
      value: report.userMessagesCount,
      color: 'from-surface to-surface',
      iconBg: 'bg-inset',
      iconColor: 'text-primary'
    },
    {
      icon: FileText,
      label: 'Avg Message Length',
      value: `${report.averageUserMessageLength} chars`,
      color: 'from-surface to-surface',
      iconBg: 'bg-inset',
      iconColor: 'text-primary'
    },
    {
      icon: Hash,
      label: 'Vocabulary Size',
      value: `${report.userVocabularySizeEstimate} words`,
      color: 'from-surface to-surface',
      iconBg: 'bg-inset',
      iconColor: 'text-primary'
    },
    {
      icon: Calendar,
      label: 'Conversation Span',
      value: `${report.conversationDaysSpan || 0} days`,
      color: 'from-surface to-surface',
      iconBg: 'bg-inset',
      iconColor: 'text-primary'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-paper via-surface to-paper">
      <div className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={onBack} 
          className="mb-8 text-foreground hover:text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isSample ? 'Back to Home' : 'Back to Dashboard'}
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-display text-5xl text-foreground md:text-7xl">
            {isSample ? 'Sample counts' : 'The counts'}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Essential insights into your communication patterns and conversation data
          </p>
          <div className="w-32 h-1 bg-gradient-to-r from-primary to-oxblood-hover mx-auto mt-6 rounded-full" />
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.6 }}
              whileHover={{ scale: 1.02, y: -4 }}
            >
              <Card className="bg-gradient-to-br from-surface to-card border border-border hover:border-border/50 transition-all duration-300 backdrop-blur-sm hover:shadow-xl hover:shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded ${stat.iconBg} flex items-center justify-center`}>
                      <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                    </div>
                    <div className="text-2xl font-bold text-foreground">
                      {stat.value}
                    </div>
                  </div>
                  <h3 className="text-foreground font-medium text-lg">{stat.label}</h3>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {(report.activityByHourOfDay || report.activityByDayOfWeek) && (
          <div className="mb-12 grid gap-6 lg:grid-cols-2">
            {report.activityByHourOfDay && (
              <Card className="border-border bg-inset">
                <CardHeader>
                  <CardTitle className="text-foreground">Hour of day</CardTitle>
                </CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.activityByHourOfDay}>
                      <XAxis dataKey="hour" hide />
                      <YAxis hide />
                      <Tooltip contentStyle={{ background: '#FFFDF8', border: '1px solid #DCD3C2', borderRadius: 2, color: '#1E1A16' }} />
                      <Bar dataKey="messageCount" fill="#8A2B2B" radius={2} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            {report.activityByDayOfWeek && (
              <Card className="border-border bg-inset">
                <CardHeader>
                  <CardTitle className="text-foreground">Day of week</CardTitle>
                </CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.activityByDayOfWeek}>
                      <XAxis dataKey="day" tick={{ fill: '#6B6258', fontSize: 11 }} tickFormatter={(value) => String(value).slice(0, 3)} />
                      <YAxis hide />
                      <Tooltip contentStyle={{ background: '#FFFDF8', border: '1px solid #DCD3C2', borderRadius: 2, color: '#1E1A16' }} />
                      <Bar dataKey="messageCount" fill="#8A2B2B" radius={2} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Most Used Words */}
        {report.mostUsedUserWords && report.mostUsedUserWords.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mb-12"
          >
            <Card className="bg-gradient-to-br from-surface to-card border border-border backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-foreground text-2xl flex items-center">
                  <TrendingUp className="h-6 w-6 mr-3 text-primary" />
                  Most Frequently Used Words
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {report.mostUsedUserWords.slice(0, 15).map((word, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 1 + index * 0.05 }}
                      whileHover={{ scale: 1.05 }}
                    >
                      <Badge 
                        variant="secondary" 
                        className="bg-gradient-to-r from-inset to-inset text-foreground border border-border hover:border-primary/50 transition-colors text-sm py-2 px-4"
                      >
                        {word.word} ({word.count})
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Activity Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Activity Summary */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2 }}
          >
            <Card className="bg-gradient-to-br from-surface to-card border border-border backdrop-blur-sm h-full">
              <CardHeader>
                <CardTitle className="text-foreground text-xl flex items-center">
                  <Clock className="h-5 w-5 mr-3 text-primary" />
                  Activity Patterns
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {report.mostActiveHour && (
                  <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg border border-border">
                    <span className="text-muted-foreground">Most Active Hour</span>
                    <span className="text-primary font-semibold">{report.mostActiveHour}</span>
                  </div>
                )}
                {report.mostActiveDay && (
                  <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg border border-border">
                    <span className="text-muted-foreground">Most Active Day</span>
                    <span className="text-primary font-semibold">{report.mostActiveDay}</span>
                  </div>
                )}
                <div className="flex items-center justify-between p-4 bg-oxblood-hover/10 rounded-lg border border-border">
                  <span className="text-muted-foreground">Avg Words per Sentence</span>
                  <span className="text-primary font-semibold">{report.averageWordsPerUserSentence}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Communication Style */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2 }}
          >
            <Card className="bg-gradient-to-br from-surface to-card border border-border backdrop-blur-sm h-full">
              <CardHeader>
                <CardTitle className="text-foreground text-xl flex items-center">
                  <Target className="h-5 w-5 mr-3 text-primary" />
                  Communication Style
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg border border-border">
                  <span className="text-muted-foreground">Question Marks Used</span>
                  <span className="text-primary font-semibold">{report.questionMarksUsedByUser || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg border border-border">
                  <span className="text-muted-foreground">Exclamation Marks Used</span>
                  <span className="text-primary font-semibold">{report.exclamationMarksUsedByUser || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-inset rounded-lg border border-border">
                  <span className="text-muted-foreground">User to AI Ratio</span>
                  <span className="text-primary font-semibold">{report.userToAiMessageRatio?.toFixed(2) || 'N/A'}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {!isSample && (
          <p className="mt-12 text-center text-sm text-muted-foreground">
            The seven cards are free for now. Generate them from the studio when you want them.
          </p>
        )}
      </div>
    </div>
  );
};

export default ReportPage;