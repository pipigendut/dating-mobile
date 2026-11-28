import React from 'react';

import { PackSheet } from '../../payments/components/PackSheet';

interface BoostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Boost packs for sale. */
export default function BoostModal({ isOpen, onClose }: BoostModalProps) {
  return <PackSheet type="boost" isOpen={isOpen} onClose={onClose} />;
}
