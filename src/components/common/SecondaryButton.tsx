import React from 'react';
import { FestiveButton } from '@/components/common/FestiveButton';

interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md' | 'lg';
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({ size = 'md', ...props }) => {
  return <FestiveButton variant="ice" size={size} {...props} />;
};
