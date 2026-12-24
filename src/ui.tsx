import type { InputHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

export const Header = ({ to, back, children }: { to: string; back: string; children?: ReactNode }) => (
  <header><Link className="link" to={to}>‹ {back}</Link>{children}</header>
);
export const Field = ({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label>{label}<input autoComplete="off" {...input} /></label>
);
export const Area = ({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) => (
  <label>{label}<textarea name={name} defaultValue={defaultValue} /></label>
);
