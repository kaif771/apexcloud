import React from 'react';
import { FestiveButton } from '@/components/common/FestiveButton';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'gold' | 'crimson' | 'snow';
  size?: 'sm' | 'md' | 'lg';
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  variant = 'crimson',
  size = 'md',
  ...props
}) => {
  return <FestiveButton variant={variant} size={size} {...props} />;
};
