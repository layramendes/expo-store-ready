import { Linking, Text } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';

export async function entrarComApple() {
  const cred = await AppleAuthentication.signInAsync({});
  return supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken! });
}
export async function excluirConta() {
  // chama a função do servidor que roda auth.admin.deleteUser
  return supabase.functions.invoke('delete-account');
}
export default function Home() {
  return <Text onPress={() => Linking.openURL('https://www.apple.com/legal/privacy/br/')}>Política de privacidade</Text>;
}
