import { Input, type InputProps } from './Input';

type Props = Pick<InputProps, 'value' | 'onChange' | 'disabled'> & { recovery?: boolean };

export function AuthenticatorCodeField({ recovery = false, onChange, ...props }: Props) {
  return (
    <Input
      label={recovery ? 'Recovery code' : 'Authenticator code'}
      helperText={
        recovery
          ? 'Enter one of your unused recovery codes.'
          : 'Enter the six-digit code from your authenticator.'
      }
      dir="ltr"
      inputMode={recovery ? 'text' : 'numeric'}
      autoComplete="one-time-code"
      pattern={recovery ? '[A-Fa-f0-9]{5}[-]?[A-Fa-f0-9]{5}' : '[0-9]{6}'}
      maxLength={recovery ? 11 : 6}
      required
      onChange={onChange}
      {...props}
    />
  );
}
