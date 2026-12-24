import { useState } from 'react';
import { useApp } from '../../app/context.ts';
import { attempt } from '../../app/feedback.ts';
import { go } from '../../app/hooks.ts';
import { endIntro } from '../../db/profiles.ts';

/** Whether the tour is open, and how it is started. */
export function useTour(page: 'today' | 'goals', fresh: boolean, onFreshDone: () => void) {
  const { data, setParent } = useApp();
  const [tour, setTour] = useState(false),
    [lastPage, setLastPage] = useState(page);
  if (page !== lastPage) {
    setLastPage(page);
    // The browser's Back can leave the page of today in the middle of the tour.
    if (lastPage === 'today') setTour(false);
  }
  const startTour = () => {
    // A tour asked for during the handover hands over too. Else it would wait unseen behind it.
    if (fresh) {
      setParent(false);
      onFreshDone();
    }
    go('/');
    setTour(true);
    void attempt(endIntro(data.profile.id, 'tour'));
  };
  return { tour, startTour, endTour: () => setTour(false) };
}
