/** Only advertise the optional OAuth provider when both deployment settings exist. */
import { LoginFields } from "@/components/auth/Forms";
export function LoginForm() {
  return (
    <LoginFields
      google={Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      )}
    />
  );
}
