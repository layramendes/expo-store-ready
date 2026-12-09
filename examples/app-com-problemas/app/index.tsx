import { Linking, Pressable, Text, View } from 'react-native';
import { entrarComGoogle } from '../src/supabase';

export default function Home() {
  return (
    <View>
      <Text>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</Text>
      <Pressable onPress={entrarComGoogle}><Text>Entrar com Google</Text></Pressable>
      <Pressable onPress={() => Linking.openURL('https://buy.stripe.com/test_plano_premium')}>
        <Text>Assinar o Premium</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL('https://app-com-problemas-exemplo.invalid/privacidade')}>
        <Text>Política de privacidade</Text>
      </Pressable>
      <Text>Login de demonstração: test@test.com</Text>
    </View>
  );
}
