/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FBIReportCard } from './FBIReportCard';
import { PIISafetyCompassCard } from './PIISafetyCompassCard';

afterEach(() => cleanup());

describe('card risk consistency and masking', () => {
  it('masks the sample email on the overall-read card until Reveal', () => {
    render(
      <FBIReportCard
        data={{
          reportTitle: 'Overall read',
          subjectCodename: { name: 'Second Draft', justification: 'A name.' },
          subjectProfileSummary: 'A summary of the chats that were read.',
          dominantInterests: [],
          communicationModalities: [],
          emotionalToneAndEngagement: 'Calm',
          informationSharingTendencies: 'Shared an email.',
          piiExamples: [{ pii: 'sam.example@example.com', context: 'Typed in a chat', category: 'Email', riskLevel: 'medium' }],
          overallInteractionStyle: 'Direct',
          disclaimer: '',
        }}
      />,
    );
    expect(screen.queryByText('sam.example@example.com')).toBeNull();
    expect(screen.getByText('Medium risk')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reveal email' }));
    expect(screen.getByText('sam.example@example.com')).toBeTruthy();
  });

  it('masks the same email on the personal-details card and shows the medium badge once per item', () => {
    render(
      <PIISafetyCompassCard
        data={{
          reportTitle: 'Personal details shared',
          awarenessScore: 'High Risk',
          summary: 'You shared 1 email address.',
          detailedBreakdown: [{
            category: 'Emails and phones',
            advice: 'These were masked before any model call.',
            riskLevel: 'medium',
            examples: ['sam.example@example.com'],
          }],
          disclaimer: '',
        }}
      />,
    );
    expect(screen.getByText('High Risk')).toBeTruthy();
    expect(screen.getAllByText('High Risk')).toHaveLength(1);
    expect(screen.getByText('Medium risk')).toBeTruthy();
    expect(screen.queryByText('sam.example@example.com')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reveal emails and phones' }));
    expect(screen.getByText('sam.example@example.com')).toBeTruthy();
  });
});
