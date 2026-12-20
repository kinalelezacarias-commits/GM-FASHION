import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

export const signInWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email.trim(), password);

export async function signUpWithEmail(email: string, password: string, fullName: string) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = fullName.trim();
  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
  }
  return credential;
}

export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());

export const logOut = () => signOut(auth);

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `O domínio "${typeof window !== 'undefined' ? window.location.hostname : 'atual'}" precisa de ser autorizado no Firebase (projeto modern-nucleus-nskhn → Authentication → Settings → Authorized domains).`;
    case 'auth/popup-blocked':
      return 'A janela de login foi bloqueada pelo navegador. Permita pop-ups ou entre com email e senha.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'O início de sessão foi cancelado antes de concluir.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta registada com este email. Selecione "Entrar" para aceder.';
    case 'auth/invalid-email':
      return 'Por favor indique um endereço de email válido.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou senha incorretos. Verifique os dados ou crie uma conta.';
    case 'auth/too-many-requests':
      return 'Demasiadas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/operation-not-allowed':
      return 'Ative o provedor "Email/Password" no Firebase (projeto modern-nucleus-nskhn → Authentication → Sign-in method) para permitir registo e login por email.';
    case 'auth/network-request-failed':
      return 'Sem ligação à internet. Verifique a rede e tente novamente.';
    default:
      return error instanceof Error && error.message
        ? 'Não foi possível concluir a autenticação neste momento. Tente novamente.'
        : 'Não foi possível iniciar sessão neste momento.';
  }
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Inicie sessão para continuar.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
