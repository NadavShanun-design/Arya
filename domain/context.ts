export type PatientContext = {
  demographics: { age: number; sex: 'male' | 'female' | 'other' };
  conditions: string[];
  medications: { name: string; dose?: string; freq?: string }[];
  allergies: string[];
  vitals: {
    lastBP?: { sys: number; dia: number; when: string };
    lastHR?: number;
    lastSpO2?: number;
    weightTrend?: Array<{ when: string; kg: number }>;
    lipidPanel?: { ldl?: number; hdl?: number; tg?: number; total?: number; when?: string };
    a1c?: { value: number; when: string };
  };
  riskFlags: string[];
};

export function buildPatientContext(input: {
  ehr: Partial<Record<string, any>>;
  wearable: import('@/wearables').WearableVitals;
}): PatientContext {
  const patient = input.ehr.Patient?.entry?.[0]?.resource ?? {};
  const gender = (patient.gender as 'male' | 'female' | 'other') ?? 'other';
  const birthDate = patient.birthDate ? new Date(patient.birthDate) : new Date('1990-01-01');
  const age = Math.max(0, Math.floor((Date.now() - birthDate.getTime()) / 31557600000));

  const conditions: string[] = (input.ehr.Condition?.entry ?? []).map((e: any) => e.resource?.code?.text).filter(Boolean);
  const meds: { name: string; dose?: string; freq?: string }[] = (input.ehr.MedicationRequest?.entry ?? [])
    .map((e: any) => ({ name: e.resource?.medicationCodeableConcept?.text }))
    .filter((m: any) => m.name);
  const allergies: string[] = (input.ehr.AllergyIntolerance?.entry ?? []).map((e: any) => e.resource?.code?.text).filter(Boolean);

  // Observations
  const obs = (input.ehr.Observation?.entry ?? []).map((e: any) => e.resource);
  let lastBP: PatientContext['vitals']['lastBP'];
  let lastHR: number | undefined;
  let lastSpO2: number | undefined;
  const weightTrend: Array<{ when: string; kg: number }> = [];
  const lipidPanel: PatientContext['vitals']['lipidPanel'] = {};
  let a1c: PatientContext['vitals']['a1c'];

  for (const o of obs) {
    const label = String(o.code?.text ?? '').toLowerCase();
    const when = o.effectiveDateTime ?? new Date().toISOString();
    if (label.includes('bp')) {
      const parts = String(o.valueString ?? '').split('/');
      const sys = Number(parts[0]);
      const dia = Number(parts[1]);
      if (!Number.isNaN(sys) && !Number.isNaN(dia)) lastBP = { sys, dia, when };
    } else if (label.includes('hr')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) lastHR = v;
    } else if (label.includes('spo2')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) lastSpO2 = v;
    } else if (label.includes('weight')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) weightTrend.push({ when, kg: v });
    } else if (label.includes('ldl')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) lipidPanel.ldl = v, lipidPanel.when = when;
    } else if (label.includes('hdl')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) lipidPanel.hdl = v, lipidPanel.when = when;
    } else if (label.includes('trig') || label.includes('tg')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) lipidPanel.tg = v, lipidPanel.when = when;
    } else if (label.includes('total cholesterol')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) lipidPanel.total = v, lipidPanel.when = when;
    } else if (label.includes('a1c')) {
      const v = Number(o.valueQuantity?.value);
      if (!Number.isNaN(v)) a1c = { value: v, when };
    }
  }

  // Wearables
  const wearableHR = input.wearable.hr?.map((h) => h.bpm) ?? [];
  const elevatedRestingHr = wearableHR.filter((bpm) => bpm > 95).length >= 3;

  const riskFlags: string[] = [];
  if (lastBP && (lastBP.sys >= 140 || lastBP.dia >= 90)) riskFlags.push('Hypertension Stage 2');
  if ((lipidPanel.ldl ?? 0) >= 160) riskFlags.push('Elevated LDL');
  if (a1c && a1c.value >= 6.5) riskFlags.push('Diabetes range A1C');
  if (elevatedRestingHr) riskFlags.push('Elevated resting HR trend');

  return {
    demographics: { age, sex: gender },
    conditions,
    medications: meds,
    allergies,
    vitals: { lastBP, lastHR, lastSpO2, weightTrend, lipidPanel, a1c },
    riskFlags,
  };
}

