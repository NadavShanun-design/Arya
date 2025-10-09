import { Sentence } from '@/voice/types';
import { PatientContext } from '@/domain/context';
import { profileContextService } from './ProfileContextService';

export async function replyToSentence(
  sentence: Sentence,
  context?: PatientContext,
): Promise<string> {
  const s = sentence.text.trim();
  
  // Get personalized prompt with profile context
  const personalizedPrompt = await profileContextService.getPersonalizedPrompt(s);
  
  // Enhanced cardio-aware hints with profile context
  const hints: string[] = [];
  
  // Profile-based insights
  const healthInsights = await profileContextService.getHealthInsights();
  if (healthInsights.length > 0) {
    hints.push(healthInsights[0]); // Use first insight as context
  }
  
  // Legacy context hints
  if (context?.vitals.lipidPanel?.ldl && context.vitals.lipidPanel.ldl >= 160) {
    hints.push(`LDL ${context.vitals.lipidPanel.ldl} mg/dL; consider statin intensity per ACC/AHA.`);
  }
  const metop = (context?.medications ?? []).find((m) => /metoprolol/i.test(m.name));
  if (metop) {
    hints.push('On Metoprolol; check if symptoms could relate to bradycardia.');
  }
  if (context?.vitals.lastBP && (context.vitals.lastBP.sys >= 140 || context.vitals.lastBP.dia >= 90)) {
    hints.push('Recent BP elevated; monitor home readings and lifestyle factors.');
  }
  
  // Personalized responses based on symptoms and profile
  const askBack = s.endsWith('?') ? '' : ' What else are you noticing?';
  
  if (s.toLowerCase().includes('chest')) {
    return (
      'Chest tightness can be cardiac or musculoskeletal. Any shortness of breath?' +
      (hints[0] ? ` (${hints[0]})` : '') +
      askBack
    );
  }
  if (s.toLowerCase().includes('dizzy')) {
    return (
      'Dizziness can relate to hydration, blood pressure, or meds. Any palpitations?' +
      (hints[0] ? ` (${hints[0]})` : '') +
      askBack
    );
  }
  
  return (
    "Got it. I'm noting your symptoms and context to refine guidance." +
    (hints[0] ? ` (${hints[0]})` : '') +
    askBack
  );
}

export async function summarizeVisit(
  transcript: Array<{ t: number; speaker: 'me' | 'clinician' | 'unknown'; text: string }>,
  context?: PatientContext,
): Promise<{
  tldr: string[];
  nextTime: string[];
  actionItems: string[];
  medChanges: string[];
  questions: string[];
}> {
  // Mock extractor with simple heuristics
  const text = transcript.map((l) => l.text).join(' ');
  const tldr = [
    'Summarized your main concerns and clinician guidance.',
    'Tracked symptoms and potential triggers.',
    context?.vitals.lastBP ? `Recent BP ${context.vitals.lastBP.sys}/${context.vitals.lastBP.dia}.` : 'Blood pressure trends noted.',
    context?.vitals.lipidPanel?.ldl ? `LDL ${context.vitals.lipidPanel.ldl} mg/dL.` : 'Lipid panel status noted.',
    'Discuss next steps if symptoms persist.',
  ];
  const nextTime = ['Bring recent home BP logs', 'Share any new symptoms timeline'];
  const actionItems = ['Hydration and sleep focus this week', 'Light activity if tolerated'];
  const medChanges = text.match(/(increase|decrease|start|stop)\s+([A-Za-z]+)/i)
    ? ['Potential med change discussed; confirm with clinician']
    : [];
  const questions = ['Anything else changed since last visit?'];
  return { tldr, nextTime, actionItems, medChanges, questions };
}


