import type { Check } from '../types.js';
import { permissoesIos } from './permissoes-ios.js';
import { manifestoPrivacidade } from './manifesto-privacidade.js';
import { exclusaoConta, loginApple } from './conta.js';
import { politicaPrivacidade } from './politica-privacidade.js';
import { textosTeste } from './textos-teste.js';
import { comprasDigitais } from './compras-digitais.js';
import { conteudoUsuario } from './conteudo-usuario.js';
import { permissoesAndroid, targetSdkAndroid } from './android.js';

/** As 10 checagens, na ordem em que aparecem no relatório. */
export const ALL_CHECKS: Check[] = [
  permissoesIos,
  manifestoPrivacidade,
  exclusaoConta,
  loginApple,
  politicaPrivacidade,
  textosTeste,
  comprasDigitais,
  conteudoUsuario,
  permissoesAndroid,
  targetSdkAndroid,
];
