import React from 'react';

import { ManagePage } from '../components/ManageKit';
import MatchPairsCard from '../components/MatchPairsCard';

/** Every match in the event, for organizers. */
export default function ManageMatchesScreen() {
  return (
    <ManagePage title="Matches">
      <MatchPairsCard />
    </ManagePage>
  );
}
