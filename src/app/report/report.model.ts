export interface PatientReport {
  patient_id: string;
  patient_name: string;
  patient_email: string;
  report_date: string;
  source: 'deepseek' | 'system';
  analysis: string;
  performance: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}