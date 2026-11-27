import type { ComponentProps } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Icon, type IconName } from './Icon';

interface Look {
  /** One `primary` per view. `quiet` is the underlined text button (Skip, Clear answer, Edit, Undo). `danger` only inside the delete dialog; `danger-outline` for the button that opens it. */
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger' | 'danger-outline';
  /** The page's main action: 48px tall. */
  main?: boolean;
  icon?: IconName;
}

const classes = ({ variant = 'secondary', main }: Look, extra?: string) => ['btn', `btn--${variant}`, main && 'btn--main', extra].filter(Boolean).join(' ');

/** An action. Navigation uses `LinkButton`. */
export function Button({ variant, main, icon, className, children, type = 'button', ...rest }: Look & ComponentProps<'button'>) {
  return (
    <button type={type} className={classes({ variant, main }, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** A router link that looks like a button. */
export function LinkButton({ variant, main, icon, className, children, ...rest }: Look & LinkProps) {
  return (
    <Link className={classes({ variant, main }, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </Link>
  );
}
