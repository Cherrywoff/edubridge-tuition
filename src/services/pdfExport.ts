import { jsPDF } from 'jspdf';
import { FeeRecord, Subject, UnifiedMarkEntry, UserRole } from '../types';
import { formatDualTime } from '../utils/time';

export interface ReportSummaryPayload {
  periodLabel: string;
  generatedForRole: UserRole;
  overallAveragePct: number;
  subjectBreakdown: { subjectName: string; averagePct: number; count: number }[];
  strongChapters: string[];
  weakChapters: string[];
  homeworkCompletionRate: number;
  totalClassesConducted: number;
  totalTeachingHours: number;
  totalRewardPoints: number;
  maxPossibleRewardPoints: number;
  quizEligibleDays: number;
  totalRewardDays: number;
  avgAttentiveness: number;
  avgDiscipline: number;
  avgParticipation: number;
  marks: UnifiedMarkEntry[];
  privateObservations?: string[];
}

export function exportAcademicReportPdf(report: ReportSummaryPayload, subjects: Subject[]): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const subMap = new Map(subjects.map((s) => [s.id, s.name]));
  const times = formatDualTime(new Date().toISOString());

  let y = 48;
  const line = (text: string, size = 11, bold = false, color: [number, number, number] = [15, 23, 42]) => {
    if (y > 770) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const wrapped = doc.splitTextToSize(text, 500);
    doc.text(wrapped, 48, y);
    y += wrapped.length * (size + 4) + 2;
  };

  line('EduBridge — Student Academic Report', 18, true, [30, 64, 175]);
  line(`Student: Aarav Sharma (IHS Dubai) • Period: ${report.periodLabel}`, 11, false, [71, 85, 105]);
  line(
    report.generatedForRole === 'teacher'
      ? `Generated (IST): ${times.india} | (Dubai): ${times.dubai}`
      : `Generated (Dubai): ${times.dubai}`,
    9,
    false,
    [100, 116, 139]
  );
  y += 10;

  line('1. Academic Performance Summary', 13, true, [30, 64, 175]);
  line(`Overall Average: ${report.overallAveragePct.toFixed(1)}% across ${report.marks.length} evaluated items`);
  for (const s of report.subjectBreakdown) {
    line(`• ${s.subjectName}: ${s.averagePct.toFixed(1)}% (${s.count} assessments)`);
  }
  line(`Strong Chapters: ${report.strongChapters.length ? report.strongChapters.join(', ') : 'Insufficient data yet'}`);
  line(`Chapters Needing Focus: ${report.weakChapters.length ? report.weakChapters.join(', ') : 'None flagged'}`);
  y += 8;

  line('2. Learning Habits & Teaching History', 13, true, [30, 64, 175]);
  line(`Total Classes Conducted: ${report.totalClassesConducted} (${report.totalTeachingHours.toFixed(1)} hours)`);
  line(`Homework Completion Rate: ${report.homeworkCompletionRate.toFixed(1)}%`);
  line(`Average Ratings (out of 5): Attentiveness ${report.avgAttentiveness.toFixed(1)} | Discipline ${report.avgDiscipline.toFixed(1)} | Participation ${report.avgParticipation.toFixed(1)}`);
  y += 8;

  line('3. Rewards & Daily Quiz Eligibility', 13, true, [30, 64, 175]);
  line(`Total Reward Points: ${report.totalRewardPoints} / ${report.maxPossibleRewardPoints}`);
  line(`Quiz Eligible Days (>=4/5): ${report.quizEligibleDays} out of ${report.totalRewardDays} tracked classes`);
  y += 8;

  line('4. Recorded Assessments', 13, true, [30, 64, 175]);
  for (const m of report.marks.slice(0, 18)) {
    line(`• [${m.date}] ${subMap.get(m.subjectId) ?? 'Subject'} — ${m.title} (${m.sourceType}): ${m.marksObtained}/${m.maxMarks} (${m.percentage}%)`, 10);
  }

  if (report.generatedForRole === 'teacher' && report.privateObservations && report.privateObservations.length > 0) {
    y += 8;
    line('5. Private Teacher Observations (Teacher-Only Copy)', 13, true, [185, 28, 28]);
    for (const obs of report.privateObservations) {
      line(`• ${obs}`, 10);
    }
  }

  doc.save(`EduBridge-Report-${report.periodLabel.replace(/\s+/g, '-')}.pdf`);
}

export function exportFeeRecordsPdf(fees: FeeRecord[]): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 48;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(30, 64, 175);
  doc.text('EduBridge — Private Tuition Fee Statement (Teacher Only)', 48, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated: ${formatDualTime(new Date().toISOString()).india}`, 48, y);
  y += 24;

  const totalDue = fees.reduce((s, f) => s + f.amountDue, 0);
  const totalPaid = fees.reduce((s, f) => s + f.amountPaid, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Billed: INR ${totalDue.toLocaleString()} | Paid: INR ${totalPaid.toLocaleString()} | Outstanding: INR ${(totalDue - totalPaid).toLocaleString()}`, 48, y);
  y += 24;

  for (const f of fees) {
    if (y > 760) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`${f.monthLabel} — [${f.status}]`, 48, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      `Due: ${f.dueDate} | Amount: ${f.currency} ${f.amountDue} | Paid: ${f.currency} ${f.amountPaid} | Balance: ${f.currency} ${Math.max(0, f.amountDue - f.amountPaid)}`,
      48,
      y
    );
    y += 14;
    if (f.transactionRef || f.paymentMethod) {
      doc.text(`Method: ${f.paymentMethod || '—'} | Ref: ${f.transactionRef || '—'} | Paid On: ${f.paymentDate || '—'}`, 48, y);
      y += 14;
    }
    if (f.remarks) {
      doc.text(`Remarks: ${f.remarks}`, 48, y);
      y += 14;
    }
    y += 8;
  }

  doc.save('EduBridge-Private-Fee-Statement.pdf');
}
