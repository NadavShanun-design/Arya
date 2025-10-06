import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { g } from '@/theme/style-variables';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { useVisitStore } from '@/state/useVisitStore';
import { usePatientContext } from '@/state/useAppStore';
import { summarizeVisit } from '@/services/ai';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function VisitSummaryScreen() {
  const visits = useVisitStore((s) => s.visits);
  const latest = visits[visits.length - 1];
  const ctx = usePatientContext();
  const summary = useMemo(async () => latest ? summarizeVisit(latest.transcript, ctx) : null, [latest, ctx]);

  const exportPdf = async () => {
    const s = await summary;
    if (!s) return;
    const html = `
      <html><body>
        <h1>Visit Summary</h1>
        <h2>TL;DR</h2><ul>${s.tldr.map((x) => `<li>${x}</li>`).join('')}</ul>
        <h2>Action Items</h2><ul>${s.actionItems.map((x) => `<li>${x}</li>`).join('')}</ul>
        <h2>Next Time</h2><ul>${s.nextTime.map((x) => `<li>${x}</li>`).join('')}</ul>
        <h2>Med Changes</h2><ul>${s.medChanges.map((x) => `<li>${x}</li>`).join('')}</ul>
        <h2>Questions</h2><ul>${s.questions.map((x) => `<li>${x}</li>`).join('')}</ul>
      </body></html>`;
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Visit Summary" />
      </View>
      <View style={{ padding: 16, gap: 12 }}>
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700 }]}>TL;DR</Text>
          <Text style={[g.bodyMedium, { color: g.neutral600 }]}>Your visit summary will appear here.</Text>
        </Card>
        <Pressable onPress={exportPdf} style={{ backgroundColor: g.primaryBlue, padding: 12, borderRadius: 10, alignItems: 'center' }}>
          <Text style={[g.labelMedium, { color: g.white }]}>Export PDF</Text>
        </Pressable>
      </View>
    </View>
  );
}


