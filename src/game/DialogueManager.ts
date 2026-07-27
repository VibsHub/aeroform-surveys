import type { CompanyId } from './constants';
import type { Department, TeachingStep } from '../data/types';
import { DialogueUI, DialogueLine } from '../ui/DialogueUI';
import { EvidenceUI } from '../ui/EvidenceUI';
import { QuizManager } from './QuizManager';
import { SaveManager } from './SaveManager';
import { AudioManager } from './AudioManager';

function stepToLines(step: TeachingStep): DialogueLine[] {
  return [
    { speaker: step.speaker, text: step.fact, label: 'The fact', sourceIds: step.sourceIds },
    { speaker: step.speaker, text: step.plainEnglish, label: 'In plain English' },
    { speaker: step.speaker, text: step.analogy, label: 'Think of it like this' },
    { speaker: step.speaker, text: step.whyItMatters, label: 'Why it matters commercially' },
    { speaker: step.speaker, text: step.camQuestion, label: 'What a CAM should ask' },
    { speaker: step.speaker, text: step.toValidate, label: 'Still to validate with the client' },
  ];
}

/** Drives one department's full conversation → evidence reveal → cross-examination → knowledge check. */
export class DialogueManager {
  private ui = new DialogueUI();
  private evidenceUi = new EvidenceUI();
  private quiz = new QuizManager();

  runDepartment(
    companyId: CompanyId,
    department: Department,
    save: SaveManager,
    audio: AudioManager,
    reducedMotion: boolean,
    onComplete: () => void,
    onExit: () => void,
  ) {
    const allLines: DialogueLine[] = [
      { speaker: department.guideName, text: department.intro, label: department.guideTitle },
      ...department.steps.flatMap(stepToLines),
    ];
    let idx = 0;

    const showNext = () => {
      if (idx >= allLines.length) {
        this.revealEvidence(companyId, department, save, audio, () => this.beginCrossExam(companyId, department, save, audio, reducedMotion, onComplete, onExit));
        return;
      }
      const line = allLines[idx];
      audio.play('blip');
      this.ui.show(line, `${idx + 1} / ${allLines.length}`, () => {
        idx++;
        showNext();
      }, reducedMotion);
    };

    showNext();
  }

  private revealEvidence(companyId: CompanyId, department: Department, save: SaveManager, audio: AudioManager, next: () => void) {
    save.addEvidence(companyId, department.evidence.id);
    audio.play('evidence');
    this.ui.hide();
    this.evidenceUi.open(
      [department.evidence],
      'New Evidence Acquired',
      () => {
        next();
      },
    );
  }

  private beginCrossExam(
    companyId: CompanyId,
    department: Department,
    save: SaveManager,
    audio: AudioManager,
    reducedMotion: boolean,
    onComplete: () => void,
    onExit: () => void,
  ) {
    const cx = department.crossExamination;
    this.ui.showChoice(`A colleague claims: "${cx.claim}"`, 'Cross-Examination', [
      {
        label: 'Objection! Present the evidence.',
        onSelect: () => {
          audio.play('correct');
          this.ui.show(
            { speaker: 'V', text: `OBJECTION! ${cx.resolution}`, label: 'Cross-Examination resolved', sourceIds: cx.sourceIds },
            'Resolved',
            () => this.beginKnowledgeCheck(companyId, department, save, audio, onComplete, onExit),
            reducedMotion,
          );
        },
      },
      {
        label: 'Let it slide.',
        onSelect: () => {
          audio.play('incorrect');
          this.ui.show(
            { speaker: 'V', text: 'No — an inaccurate claim left unchallenged becomes a bad account plan. V raises a hand: "Objection!"' },
            'Try again',
            () => this.beginCrossExam(companyId, department, save, audio, reducedMotion, onComplete, onExit),
            reducedMotion,
          );
        },
      },
    ]);
  }

  private beginKnowledgeCheck(
    companyId: CompanyId,
    department: Department,
    save: SaveManager,
    audio: AudioManager,
    onComplete: () => void,
    onExit: () => void,
  ) {
    this.ui.hide();
    this.quiz.runSingle(department.knowledgeCheck, `Knowledge Check — ${department.name}`, () => {
      save.markDepartmentComplete(companyId, department.id);
      onComplete();
    }, audio);
  }

  cancel() {
    this.ui.hide();
    this.evidenceUi.close();
    this.quiz.hide();
  }
}
