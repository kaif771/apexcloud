import React from 'react';
import { SnowfallBackground } from '@/components/common/SnowfallBackground';

interface SnowParticlesProps {
  density?: 'subtle' | 'normal' | 'off';
  showDecorations?: boolean;
}

export const SnowParticles: React.FC<SnowParticlesProps> = ({
  density = 'subtle',
  showDecorations = true,
}) => {
  return <SnowfallBackground density={density} showDecorations={showDecorations} />;
};
