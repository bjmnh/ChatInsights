import React from 'react';
import { isThinProfileLabel, sentenceCase, toHashtag } from '../../lib/insights/hydratePremium';
import { motion } from 'framer-motion';
import { Button } from '../ui/button';
import { Hash, MessageSquare, Heart, Repeat2, MoreHorizontal } from 'lucide-react';
import { CARD_HEADINGS } from '../../lib/insights/cardCopy';

interface SocialPost {
  id: string;
  content: string;
  timestamp: string;
  likes?: number;
  retweets?: number;
  replies?: number;
}

interface DigitalDoppelgangerData {
  reportTitle: string;
  handle: string;
  bio: string;
  topHashtags: string[];
  personalityTraits?: string[];
  posts?: SocialPost[];
  disclaimer: string;
}

interface DigitalDoppelgangerCardProps {
  data: DigitalDoppelgangerData;
  onNavigate?: (direction: 'prev' | 'next') => void;
  showNavigation?: boolean;
}

export const DigitalDoppelgangerCard: React.FC<DigitalDoppelgangerCardProps> = ({ 
  data, 
  onNavigate, 
  showNavigation = false 
}) => {
  // Generate a profile picture using a simple pattern based on handle
  const getProfilePicture = (handle: string) => {
    const colors = ['bg-primary', 'bg-primary', 'bg-oxblood-hover', 'bg-primary', 'bg-primary', 'bg-oxblood-hover'];
    const colorIndex = handle.length % colors.length;
    return colors[colorIndex];
  };

  const profileBgColor = getProfilePicture(data.handle);
  const rawName = data.handle.replace('@', '').split(/(?=[A-Z])/).join(' ').trim();
  const headline = isThinProfileLabel(rawName) || rawName === 'your-chats' ? 'A sketch from your chats' : sentenceCase(rawName);
  const posts = (data.posts ?? []).filter((post) => post.content.trim());

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.8 }}
      className="min-h-screen bg-background text-foreground relative px-3 sm:px-0"
    >
      {/* Navigation Controls */}
      {showNavigation && onNavigate && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('prev')}
            className="absolute top-8 left-8 z-50 bg-surface hover:bg-inset text-foreground border border-border"
          >
            ← Previous
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('next')}
            className="absolute top-8 right-8 z-50 bg-surface hover:bg-inset text-foreground border border-border"
          >
            Next →
          </Button>
        </>
      )}

      <div className="max-w-2xl mx-auto">
        {/* Twitter-like Header */}
        <motion.div 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="sticky top-9 bg-paper/90 backdrop-blur-sm border-b border-border p-4 z-30"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">{CARD_HEADINGS.doppelganger.kicker}</p>
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold">{CARD_HEADINGS.doppelganger.title}</h1>
            <MoreHorizontal className="h-5 w-5 text-muted-foreground" />
          </div>
        </motion.div>

        {/* Profile Section */}
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="p-6 border-b border-border"
        >
          {/* Cover Photo Area */}
          <div className="h-32 bg-gradient-to-r from-primary to-oxblood-hover rounded-lg mb-4 relative">
            <div className="absolute inset-0 bg-transparent rounded-lg" />
          </div>

          {/* Profile Info */}
          <div className="relative -mt-16 mb-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className={`w-24 h-24 ${profileBgColor} rounded-full border-4 border-surface flex items-center justify-center text-2xl font-bold text-primary-foreground`}
            >
              {data.handle.replace('@', '').charAt(0).toUpperCase()}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <h2 className="text-xl font-bold mb-1">
              {headline}
            </h2>
            <p className="text-muted-foreground mb-3">{data.handle}</p>
            
            <p className="text-foreground mb-4 leading-relaxed">
              {data.bio}
            </p>
            <p className="text-sm text-muted-foreground">A playful sketch from this report. Not a real account, and not a follower count.</p>
          </motion.div>
        </motion.div>

        {/* Hashtags Section */}
        {data.topHashtags && data.topHashtags.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="p-6 border-b border-border"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Hash className="h-5 w-5 mr-2 text-primary" />
              Frequently Used
            </h3>
            <div className="flex flex-wrap gap-2">
              {data.topHashtags.map((hashtag, index) => (
                <motion.span
                  key={`hashtag-${index}`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 1.2 + index * 0.1 }}
                  className="px-3 py-1 bg-inset text-primary rounded-full text-sm border border-border hover:bg-inset transition-colors cursor-pointer"
                >
                  {toHashtag(hashtag)}
                </motion.span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Posts Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4 }}
          className="divide-y divide-border"
        >
          <div className="p-4 border-b border-border">
            <h3 className="text-lg font-semibold">Posts</h3>
          </div>

          {posts.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">Nothing in these chats to turn into a post.</p>
          )}
          {posts.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.6 + index * 0.2 }}
              className="p-4 hover:bg-inset transition-colors cursor-pointer"
            >
              <div className="flex space-x-3">
                {/* Profile Picture */}
                <div className={`w-10 h-10 ${profileBgColor} rounded-full flex items-center justify-center text-sm font-bold text-primary-foreground flex-shrink-0`}>
                  {data.handle.replace('@', '').charAt(0).toUpperCase()}
                </div>

                {/* Post Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-bold text-foreground">
                      {headline}
                    </span>
                    <span className="text-muted-foreground">{data.handle}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground text-sm">{post.timestamp}</span>
                  </div>

                  <p className="text-foreground mb-3 leading-relaxed">
                    {post.content}
                  </p>

                  {/* Engagement Actions */}
                  {post.likes != null && post.retweets != null && post.replies != null && (
                  <div className="flex items-center justify-between max-w-md text-muted-foreground">
                    <span className="flex items-center space-x-2"><MessageSquare className="h-4 w-4" /><span className="text-sm">{post.replies}</span></span>
                    <span className="flex items-center space-x-2"><Repeat2 className="h-4 w-4" /><span className="text-sm">{post.retweets}</span></span>
                    <span className="flex items-center space-x-2"><Heart className="h-4 w-4" /><span className="text-sm">{post.likes}</span></span>
                  </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Personality Traits */}
        {data.personalityTraits && data.personalityTraits.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.4 }}
            className="p-6 border-t border-border"
          >
            <h3 className="text-lg font-semibold mb-4">Personality Insights</h3>
            <div className="grid grid-cols-2 gap-3">
              {data.personalityTraits.map((trait, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 2.6 + index * 0.1 }}
                  className="bg-inset p-3 rounded-lg border border-border text-center"
                >
                  <span className="text-muted-foreground text-sm">{trait}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3 }}
          className="p-6 text-center border-t border-border"
        >
          {data.disclaimer ? <p className="text-muted-foreground text-sm">{data.disclaimer}</p> : null}
        </motion.div>
      </div>
    </motion.div>
  );
};