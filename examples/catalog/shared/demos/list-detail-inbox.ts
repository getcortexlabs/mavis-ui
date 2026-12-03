export interface InboxMessage {
  id: string
  from: string
  subject: string
  preview: string
  body: string
}

const people = [
  'Ana Ribeiro',
  'Theo Martins',
  'Lia Okafor',
  'Sam Duarte',
  'Noor Haddad',
  'Iris Vale',
]
const topics: [string, string][] = [
  ['Notes from the river trip', 'Notas da viagem ao rio'],
  ['The kitchen table plan', 'O plano da mesa da cozinha'],
  ['Saturday market list', 'Lista da feira de sábado'],
  ['Photos from the coast', 'Fotos do litoral'],
  ['A slower morning', 'Uma manhã mais lenta'],
  ['Books for the winter', 'Livros para o inverno'],
  ['The garden in April', 'O jardim em abril'],
  ['Train times to the hills', 'Horários do trem para a serra'],
  ['A recipe worth keeping', 'Uma receita para guardar'],
  ['Letters from the studio', 'Cartas do ateliê'],
  ['Where the light falls', 'Onde a luz cai'],
  ['One more walk', 'Mais uma caminhada'],
]

/** Keys are identities: they stay with a message when the list is sorted, filtered or reloaded. */
export function inbox(pt: boolean): InboxMessage[] {
  return topics.map(([en, br], index) => {
    const subject = pt ? br : en
    return {
      id: `msg-${String(index + 1).padStart(2, '0')}`,
      from: people[index % people.length]!,
      subject,
      preview: pt ? 'Abra para ler a mensagem inteira.' : 'Open to read the whole message.',
      body: pt
        ? `${subject}. Escrevo devagar, sem pressa de terminar. Conte o que achou quando tiver um tempo.`
        : `${subject}. I am writing this slowly, with no rush to finish. Tell me what you think when you have a moment.`,
    }
  })
}
