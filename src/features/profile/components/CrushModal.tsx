import React from 'react';

import { PackSheet } from '../../payments/components/PackSheet';

interface CrushModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Crush packs for sale. */
export default function CrushModal({ isOpen, onClose }: CrushModalProps) {
  return <PackSheet type="crush" isOpen={isOpen} onClose={onClose} />;
}
