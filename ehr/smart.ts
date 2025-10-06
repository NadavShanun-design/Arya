// SMART on FHIR stub interfaces for Expo Go compatibility.

export type FhirType =
  | 'Patient'
  | 'Condition'
  | 'MedicationStatement'
  | 'MedicationRequest'
  | 'AllergyIntolerance'
  | 'Observation';

export type FhirBundle<T = any> = { resourceType: 'Bundle'; entry: Array<{ resource: T }> };

export async function discover(iss: string): Promise<{ authorize: string; token: string }> {
  // Stub: return mock endpoints
  return { authorize: iss + '/auth', token: iss + '/token' };
}

export async function authorize(): Promise<{ accessToken: string; patientId: string }> {
  // Stub: mock token
  return { accessToken: 'stub-token', patientId: 'patient-123' };
}

export async function getResources(
  types: FhirType[],
): Promise<Record<FhirType, FhirBundle>> {
  // Return a minimal set of R4 resources for demo purposes
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);

  const Observation = {
    resourceType: 'Bundle',
    entry: [
      { resource: { resourceType: 'Observation', code: { text: 'BP' }, valueString: '152/96', effectiveDateTime: iso(daysAgo(2)) } },
      { resource: { resourceType: 'Observation', code: { text: 'HR' }, valueQuantity: { value: 88 }, effectiveDateTime: iso(daysAgo(1)) } },
      { resource: { resourceType: 'Observation', code: { text: 'SpO2' }, valueQuantity: { value: 97 }, effectiveDateTime: iso(daysAgo(1)) } },
      { resource: { resourceType: 'Observation', code: { text: 'Weight' }, valueQuantity: { value: 81 }, effectiveDateTime: iso(daysAgo(7)) } },
      { resource: { resourceType: 'Observation', code: { text: 'LDL' }, valueQuantity: { value: 172 }, effectiveDateTime: iso(daysAgo(175)) } },
    ],
  } as FhirBundle;

  const Patient = {
    resourceType: 'Bundle',
    entry: [
      { resource: { resourceType: 'Patient', gender: 'female', birthDate: '1990-01-01' } },
    ],
  } as FhirBundle;

  const Condition = {
    resourceType: 'Bundle',
    entry: [
      { resource: { resourceType: 'Condition', code: { text: 'Hypertension' } } },
    ],
  } as FhirBundle;

  const MedicationRequest = {
    resourceType: 'Bundle',
    entry: [
      { resource: { resourceType: 'MedicationRequest', medicationCodeableConcept: { text: 'Metoprolol 25 mg' } } },
    ],
  } as FhirBundle;

  const MedicationStatement = { resourceType: 'Bundle', entry: [] } as FhirBundle;

  const AllergyIntolerance = {
    resourceType: 'Bundle',
    entry: [
      { resource: { resourceType: 'AllergyIntolerance', code: { text: 'Penicillin' } } },
    ],
  } as FhirBundle;

  const map: Record<FhirType, FhirBundle> = {
    Patient,
    Condition,
    MedicationRequest,
    MedicationStatement,
    AllergyIntolerance,
    Observation,
  } as any;

  const out: Partial<Record<FhirType, FhirBundle>> = {};
  for (const t of types) out[t] = map[t];
  return out as Record<FhirType, FhirBundle>;
}



