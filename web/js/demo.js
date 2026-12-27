// Dados fictícios da demonstração: 8 semanas de estudo de alguém inventado.

import { hojeIso, somaDias } from './ui.js?v=0.7.2';

export function criarDemo() {
  const hoje = hojeIso(), ha = (n) => somaDias(hoje, -n);
  const F = (idioma, situacao, frase, pt, soa, acertos, proxima) => ({ idioma, situacao, frase, pt, soa, acertos, proxima: proxima === null ? '' : somaDias(hoje, proxima) });
  const frases = [
    F('Italiano', 'Cumprimentar', 'Buongiorno', 'Bom dia', 'buon-DJÓR-no', 5, 21), F('Italiano', 'Cumprimentar', 'Grazie', 'Obrigado', 'GRÁ-tsie', 4, 9),
    F('Italiano', 'Pedir', 'Vorrei un caffè', 'Eu gostaria de um café', 'vor-RÉI un kaf-FÉ', 3, 0), F('Italiano', 'Restaurante', 'Il conto, per favore', 'A conta, por favor', 'il KÔN-to, per fa-VÔ-re', 1, 0),
    F('Italiano', 'Transporte', "Dov'è la stazione?", 'Onde fica a estação?', 'do-VÉ la sta-TSIÔ-ne', 0, 0), F('Italiano', 'Transporte', 'Un biglietto per Roma', 'Uma passagem para Roma', 'un bi-LHÉT-to per RÔ-ma', 0, null),
    F('Italiano', 'Hotel', 'Ho una prenotazione', 'Tenho uma reserva', 'ó una pre-no-ta-TSIÔ-ne', 0, null),
    F('Inglês', 'Reunião', "Let's circle back to this later", 'Vamos voltar a este ponto depois', '', 4, 5), F('Inglês', 'Reunião', 'Could you walk me through it?', 'Pode me explicar passo a passo?', '', 3, 0),
    F('Inglês', 'Entrevista', 'I was in charge of the migration', 'Eu fui responsável pela migração', '', 2, 2), F('Inglês', 'Reunião', 'We are on track to meet the deadline', 'Estamos no caminho para cumprir o prazo', '', 0, null),
    F('Espanhol', 'Falsos amigos', 'La comida está exquisita', 'A comida está deliciosa', '', 1, 1),
  ];
  const erros = [
    { idioma: 'Inglês', data: ha(9), frase: 'I have 10 years in this company', certa: 'I have been at this company for 10 years', porque: 'Algo que começou no passado e continua: present perfect com for.', acertos: 1, proxima: hoje, superado: false },
    { idioma: 'Inglês', data: ha(5), frase: 'We need to make a meeting', certa: 'We need to have a meeting', porque: 'Reunião se usa com have ou hold, não com make.', acertos: 0, proxima: hoje, superado: false },
    { idioma: 'Inglês', data: ha(40), frase: 'I am agree with you', certa: 'I agree with you', porque: 'Agree já é o verbo, sem am.', acertos: 4, proxima: somaDias(hoje, 20), superado: true },
  ];
  const C = (n, tema, a, b, c, d, nota, melhorar) => ({ idioma: 'Inglês', data: ha(n), tema, fluencia: a, gramatica: b, vocabulario: c, interacao: d, nota, melhorar });
  const conversas = [
    C(36, 'Reunião de status, 15 min', 'B1', 'A2', 'B1', 'B1', 'Médio', 'Verbos no passado.'), C(29, 'Entrevista', 'B1', 'B1', 'B1', 'B1', 'Médio', 'Dar exemplos com números.'),
    C(22, 'Apresentação de projeto, 15 min', 'B2', 'B1', 'B1', 'B1', 'Bom', 'Ligar as ideias com however e therefore.'), C(15, 'Reunião de orçamento, 15 min', 'B1', 'B1', 'B2', 'B1', 'Bom', 'Discordar com mais educação.'),
    C(8, 'Entrevista', 'B2', 'B1', 'B1', 'B2', 'Bom', 'Present perfect para tempo de empresa.'), C(1, 'Reunião de incidente, 15 min', 'B2', 'B1', 'B2', 'B2', 'Bom', 'Usar have a meeting.'),
  ];
  const revisoes = [];
  const R = (n, idioma, item, antes, acertou) => revisoes.push({ data: ha(n), idioma, tipo: 'frase', item, acertou, antes, depois: acertou ? antes + 1 : 0 });
  [[44, 1], [37, 2], [30, 2], [23, 4], [16, 3], [9, 5], [2, 4]].forEach(([n, q], s) => {
    for (let i = 0; i < q; i += 1) { R(n, 'Inglês', `item ${s}-${i}`, 2, true); R(n, 'Italiano', `item ${s}-${i}`, 2, true); }
    if (s === 2 || s === 5) { R(n, 'Inglês', `item ${s}-x`, 3, false); R(n, 'Italiano', `item ${s}-x`, 3, false); }
  });
  const E = (n, idioma, tipo, item, acertou) => revisoes.push({ data: ha(n), idioma, tipo, item, acertou, antes: 0, depois: acertou ? 1 : 0 });
  [[12, false], [11, false], [10, true]].forEach(([n, ok]) => { E(n, 'Inglês', 'frase', 'Could you walk me through it?', ok); E(n, 'Italiano', 'frase', "Dov'è la stazione?", ok); });
  E(4, 'Inglês', 'erro', 'We need to make a meeting', false); E(6, 'Inglês', 'frase', 'I was in charge of the migration', true);
  const dias = [...new Set([...revisoes.map((r) => r.data), ...conversas.map((c) => c.data), ...[1, 2, 3, 4, 5, 6].map(ha)])].sort();
  return { hoje, nome: 'Demonstração', frases, erros, conversas, revisoes, dias };
}
