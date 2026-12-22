import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { resetStep } from '../../db/actions.ts';
import type { ID } from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { Dialog } from '../Dialog/Dialog.tsx';
import shared from '../shared.module.css';
import s from './StepPanel.module.css';

export function ResetStep({ goalId, stepId }: { goalId: ID; stepId: ID }) {
  const { attempt } = useApp();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`${shared.ghost} ${s.reset}`}
        onClick={() => setAsking(true)}
      >
        {t.step.reset}
      </button>
      {asking && (
        <Dialog title={t.step.reset} centered onClose={() => setAsking(false)}>
          <p>{t.step.resetAsk}</p>
          <div className={shared.row}>
            <button type="button" className={shared.btn} onClick={() => setAsking(false)}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className={shared.primary}
              onClick={() => {
                setAsking(false);
                void attempt(resetStep(goalId, stepId));
              }}
            >
              {t.step.reset}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
