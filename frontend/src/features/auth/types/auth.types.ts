export type AuthMode = "login" | "register";

export interface AuthFieldErrors {
  name?: string;
  email?: string;
  password?: string;
}
